"use server"

import { auth } from "@clerk/nextjs/server"
import { runs, tasks } from "@trigger.dev/sdk"
import { lt, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import type { runWorkflowTask } from "@/features/workflows/tasks/run-workflow"

import { liveblocks } from "@/lib/liveblocks"
import { db } from "@/lib/db"
import {
  createWorkflow,
  deleteWorkflow,
  saveWorkflowGraph,
} from "@/features/workflows/data"
import { freeWorkflowUsage, WorkflowGraph } from "@/features/workflows/lib/schema"

const FREE_WORKFLOW_RUN_LIMIT = 5

export async function createWorkflowAction(name: string) {
  const { orgId } = await auth()

  if (!orgId) {
    throw new Error("No active organization")
  }

  const workflow = await createWorkflow(orgId, name)

  revalidatePath("/workflows", "layout")
  redirect(`/workflows/${workflow.id}`)
}

export async function deleteWorkflowAction(id: string) {
  const { orgId } = await auth()

  if (!orgId) {
    throw new Error("No active organization")
  }

  const workflow = await deleteWorkflow(orgId, id)

  if (!workflow) {
    throw new Error("Workflow not found")
  }

  // The workflow id doubles as its Liveblocks room id — clean it up too.
  await liveblocks.deleteRoom(id)

  revalidatePath("/workflows", "layout")
  redirect("/workflows")
}

export async function runWorkflowAction({
  id,
  graph,
}: {
  id: string
  graph: WorkflowGraph
}) {
  const { orgId, userId, has } = await auth()

  if (!orgId || !userId) {
    throw new Error("No active organization")
  }

  const includesAgent = graph.nodes.some((node) => node.data.type === "agent")
  if (includesAgent && !has({ plan: "org:pro" })) {
    throw new Error("The Pro plan is required to run workflows with Agent nodes")
  }

  await saveWorkflowGraph({ orgId, id, graph })

  if (!has({ plan: "org:pro" })) {
    const [usage] = await db
      .insert(freeWorkflowUsage)
      .values({ userId, runCount: 1 })
      .onConflictDoUpdate({
        target: freeWorkflowUsage.userId,
        set: {
          runCount: sql`${freeWorkflowUsage.runCount} + 1`,
          updatedAt: new Date(),
        },
        setWhere: lt(freeWorkflowUsage.runCount, FREE_WORKFLOW_RUN_LIMIT),
      })
      .returning({ runCount: freeWorkflowUsage.runCount })

    if (!usage) {
      throw new Error("You have used all 5 free workflow runs. Upgrade to Pro to continue.")
    }
  }

  const handle = await tasks.trigger<typeof runWorkflowTask>(
    "run-workflow",
    { workflowId: id, orgId },
    { tags: [`workflow:${id}`] }
  )

  return handle
}

export async function cancelWorkflowRunAction(runId: string) {
  const { orgId } = await auth()
  if (!orgId) throw new Error("No active organization")
  await runs.cancel(runId)
}
