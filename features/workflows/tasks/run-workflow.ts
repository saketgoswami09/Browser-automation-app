import toposort from "toposort"
import { logger, metadata, task } from "@trigger.dev/sdk"
import { Stagehand } from "@browserbasehq/stagehand"
import { nodeExecutors } from "@/features/workflows/nodes/node-executors"
import {
  interpolate,
  type NodeOutputs,
} from "@/features/workflows/lib/interpolate"
import { getWorkflow } from "@/features/workflows/data"
import type { WorkflowGraph } from "@/features/workflows/lib/schema"

type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue }

// One entry per node the run will walk, published to the run's metadata under
// "steps" so the canvas can watch each node move through its lifecycle live.
export type RunStep = {
  nodeId: string
  nodeType: string
  title: string
  status: "pending" | "running" | "done" | "failed"
  startedAt?: string
  completedAt?: string
  durationMs?: number
  output?: JsonValue
  error?: string
}

// The Trigger.dev task the Run button fires. It loads the saved graph, works out
// what order the nodes should run in, and walks them. For now each node just
// announces itself â€” real execution (per-node executors, live progress, browser
// sessions) gets layered on from here.
export const runWorkflowTask = task({
  id: "run-workflow",
  run: async ({ workflowId, orgId }: { workflowId: string; orgId: string }) => {
    const workflow = await getWorkflow(orgId, workflowId)
    if (!workflow?.graph) throw new Error(`Workflow ${workflowId} has no graph`)

    const graph = workflow.graph as WorkflowGraph
    const { nodes, edges } = graph
    const byId = new Map(nodes.map((n) => [n.id, n]))

    // Run only connected nodes â€” anything touching an edge. Orphans dropped on
    // the canvas are skipped. toposort orders them and throws on a cycle.
    const connected = new Set(edges.flatMap((e) => [e.source, e.target]))
    const order = toposort
      .array(
        nodes.map((n) => n.id),
        edges.map((e) => [e.source, e.target])
      )
      .filter((id) => connected.has(id))

    logger.log(`Running workflow ${workflow.name}`, { steps: order.length })

    let steps: RunStep[] = order.map((nodeId) => {
      const node = byId.get(nodeId)!
      return {
        nodeId,
        nodeType: node.data.type,
        title: node.data.title,
        status: "pending",
      }
    })
    metadata.set("steps", steps)

    async function updateStep(nodeId: string, update: Partial<RunStep>) {
      steps = steps.map((step) =>
        step.nodeId === nodeId ? { ...step, ...update } : step
      )
      metadata.set("steps", steps)
      await metadata.flush()
    }

    // The run owns one Browserbase session, opened lazily on the first browser step
    // and reused by every later one, so the recording spans the whole flow. The
    // LLM routes through Browserbase's Model Gateway (BROWSERBASE_API_KEY), so no
    // separate provider key is needed.
    let stagehand: Stagehand | undefined
    let sessionId: string | undefined
    const getStagehand = async () => {
      if (stagehand) return stagehand
      stagehand = new Stagehand({
        env: "BROWSERBASE",
        apiKey: process.env.BROWSERBASE_API_KEY!,
        model: "google/gemini-2.5-flash",
        browserbaseSessionCreateParams: {
          userMetadata: { relayaOrgId: orgId },
        },
        // Pino's logging backend spawns a thread-stream worker (lib/worker.js)
        // that can't be resolved inside trigger.dev's bundled output. Disable it â€”
        // the option exists for exactly these minimal/bundled environments.
        disablePino: true,
      })
      await stagehand.init()
      sessionId = stagehand.browserbaseSessionID
      return stagehand
    }

    // Each node's result, keyed by its id, so later nodes can pull from it.
    // Because we walk in dependency order, every id a node references is already
    // populated by the time we run it.
    const outputs: NodeOutputs = {}

    for (const id of order) {
      const node = byId.get(id)!
      logger.log(`Running step: ${node.data.title}`)

      const executor = nodeExecutors[node.data.type]
      if (!executor) {
        const startedAt = new Date().toISOString()
        const completedAt = new Date().toISOString()
        await updateStep(id, {
          status: "done",
          startedAt,
          completedAt,
          durationMs: 0,
        })
        continue
      }

      // Mark running before the executor and flush immediately: the "done" set
      // below happens before the SDK's next background flush, so without forcing
      // it here the "running" state is overwritten and the canvas never spins.
      const startedAt = new Date().toISOString()
      await updateStep(id, { status: "running", startedAt })

      // Swap {{ nodeId.path }} placeholders for upstream output before running.
      try {
        const values = Object.fromEntries(
          Object.entries(node.data.values).map(([key, text]) => [
            key,
            interpolate({ text, outputs }),
          ])
        )
        const output = await executor({ values, getStagehand })
        outputs[id] = output
        const recordedOutput = JSON.parse(JSON.stringify(output)) as JsonValue
        const completedAt = new Date().toISOString()
        await updateStep(id, {
          status: "done",
          completedAt,
          durationMs: new Date(completedAt).getTime() - new Date(startedAt).getTime(),
          output: recordedOutput,
        })
      } catch (error) {
        // Flush the "failed" state before the throw unwinds the run: a thrown run
        // returns no output, so this flushed metadata is the only way the canvas
        // ever learns which node failed.
        const completedAt = new Date().toISOString()
        await updateStep(id, {
          status: "failed",
          completedAt,
          durationMs: new Date(completedAt).getTime() - new Date(startedAt).getTime(),
          error: error instanceof Error ? error.message : String(error),
        })
        await stagehand?.close()
        throw error
      }
    }

    await stagehand?.close()

    return { steps, sessionId }
  },
})
