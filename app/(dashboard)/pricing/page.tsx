import { auth } from "@clerk/nextjs/server"
import { Sparkles } from "lucide-react"
import { redirect } from "next/navigation"

import { PlanCards } from "./plan-cards"
import styles from "./pricing.module.css"

export default async function PricingPage() {
  const { orgId } = await auth()

  if (!orgId) {
    redirect("/choose-organization")
  }

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <header className={styles.heading}>
          <span className={styles.eyebrow}>
            <Sparkles size={14} aria-hidden="true" />
            Plans
          </span>
          <h1>Simple plans for better workflows</h1>
          <p>Start for free, then upgrade your organization when you need more.</p>
        </header>

        <PlanCards />
        <p className={styles.footnote}>Billed monthly. Manage or cancel anytime.</p>
      </div>
    </main>
  )
}
