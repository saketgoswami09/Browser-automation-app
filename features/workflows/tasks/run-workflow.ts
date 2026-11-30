import toposort from "toposort"
import { logger, task } from "@trigger.dev/sdk"
import { Stagehand } from "@browserbasehq/stagehand"

import { nodeExecutors } from "@/features/workflows/nodes/node-executors"
import { getWorkflow } from "@/features/workflows/data"

export const runWorkflowTask = task({
  id: "run-workflow",

  run: async ({
    workflowId,
    orgId,
  }: {
    workflowId: string
    orgId: string
  }) => {
    const workflow = await getWorkflow(orgId, workflowId)

    if (!workflow?.graph) {
      throw new Error(`Workflow ${workflowId} has no graph`)
    }

    const { nodes, edges } = workflow.graph
    const byId = new Map(nodes.map((node) => [node.id, node]))

    const connected = new Set(
      edges.flatMap((edge) => [edge.source, edge.target])
    )

    const order = toposort
      .array(
        nodes.map((node) => node.id),
        edges.map((edge) => [edge.source, edge.target])
      )
      .filter((id) => connected.has(id))

    logger.log(`Running workflow ${workflow.name}`, {
      steps: order.length,
    })

    let stagehand: Stagehand | undefined

    const getStagehand = async (): Promise<Stagehand> => {
      if (stagehand) return stagehand

      const instance = new Stagehand({
        env: "BROWSERBASE",
        apiKey: process.env.BROWSERBASE_API_KEY!,
        model: "google/gemini-2.5-flash",
        disablePino: true,
      })

      // Assign before init so the finally block can attempt cleanup
      // even if initialization throws.
      stagehand = instance
      await instance.init()

      return instance
    }

    try {
      for (const id of order) {
        const node = byId.get(id)

        if (!node) {
          throw new Error(`Workflow node ${id} was not found`)
        }

        logger.log(`Running step: ${node.data.title}`)

        const executor = nodeExecutors[node.data.type]

        if (executor) {
          await executor({
            values: node.data.values,
            getStagehand,
          })
        }
      }

      return { steps: order.length }
    } finally {
      await stagehand?.close()
    }
  },
})