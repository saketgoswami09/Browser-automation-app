import { auth } from "@clerk/nextjs/server"
import { notFound, redirect } from "next/navigation"

import { createWorkflow } from "@/features/workflows/data"
import { listWorkflows } from "@/features/workflows/data"

export default async function DashboardPage() {
  const { orgId } = await auth()
  if (!orgId) notFound()

  const [workflow] = await listWorkflows(orgId)

  if (workflow) {
    redirect(`/workflows/${workflow.id}`)
  }

  const createdWorkflow = await createWorkflow(orgId, "Untitled workflow")
  redirect(`/workflows/${createdWorkflow.id}`)
}
