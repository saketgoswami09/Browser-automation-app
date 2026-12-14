import { PricingTable } from "@clerk/nextjs"
import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"

export default async function PricingPage() {
  const { orgId } = await auth()

  if (!orgId) {
    redirect("/choose-organization")
  }

  return (
    <main className="min-h-0 flex-1 overflow-y-auto bg-background">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-10 md:px-10">
        <header className="max-w-2xl space-y-3">
          <p className="text-sm font-medium text-muted-foreground">
            Organization billing
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            Choose the right plan for your team
          </h1>
          <p className="text-muted-foreground">
            Upgrade your organization to Pro to unlock more for your workflows.
          </p>
        </header>

        <PricingTable
          for="organization"
          newSubscriptionRedirectUrl="/workflows"
        />
      </div>
    </main>
  )
}
