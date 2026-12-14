import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import { CreateWorkflowButton } from "../create-workflow-button"
import { Workflow } from "lucide-react"

export default async function DashboardPage() {
  const { orgId } = await auth()

  if (!orgId) {
    redirect("/choose-organization")
  }

  return (
    <main className="flex size-full items-center justify-center px-6">
      <div className="flex max-w-2xl flex-col items-center text-center">
        <div className="mb-7 flex size-14 items-center justify-center rounded-xl bg-muted">
          <Workflow className="size-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-medium tracking-tight">
          No workflow selected
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">
          Select a workflow from the sidebar
          <br className="hidden sm:block" /> or create a new one to get started.
        </p>
        <CreateWorkflowButton />
      </div>
    </main>
  )
}
