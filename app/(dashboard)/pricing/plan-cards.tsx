"use client"

import { usePlans } from "@clerk/nextjs/experimental"
import { CheckoutButton } from "@clerk/nextjs/experimental"
import { Check, Sparkles } from "lucide-react"
import Link from "next/link"

import styles from "./pricing.module.css"

export function PlanCards() {
  const { data: plans, isLoading, isError } = usePlans({
    for: "organization",
    pageSize: 50,
  })
  const freePlan = plans.find((plan) => plan.isDefault)
  const proPlan = plans.find((plan) => plan.slug === "pro")

  if (isLoading) {
    return <div className={styles.loading} aria-label="Loading plans" />
  }

  if (isError || !freePlan || !proPlan) {
    return (
      <p className={styles.planError} role="status">
        Plans are temporarily unavailable. Please try again shortly.
      </p>
    )
  }

  return (
    <section className={styles.planGrid} aria-label="Choose a plan">
      <article className={styles.planCard}>
        <div>
          <p className={styles.planName}>Free</p>
          <p className={styles.price}>$0<span>/month</span></p>
          <p className={styles.description}>
            Build and run browser workflows with your team.
          </p>
        </div>
        <Link className={styles.freeAction} href="/workflows">
          Continue with Free
        </Link>
        <ul className={styles.features}>
          <li><Check aria-hidden="true" /> Visual workflow editor</li>
          <li><Check aria-hidden="true" /> Open URL, Act, Extract, Observe, and email steps</li>
          <li><Check aria-hidden="true" /> Five workflow runs per user</li>
          <li><Check aria-hidden="true" /> Run history and step outputs</li>
        </ul>
      </article>

      <article className={styles.proCard}>
        <div className={styles.recommended}>
          <Sparkles size={15} aria-hidden="true" />
          Recommended
        </div>
        <div className={styles.proContent}>
          <p className={styles.planName}>Pro</p>
          <p className={styles.price}>
            {proPlan.fee?.currencySymbol ?? "$"}
            {proPlan.fee?.amountFormatted ?? "20"}
            <span>/month</span>
          </p>
          <p className={styles.description}>
            Unlock advanced automation for your organization.
          </p>
          <CheckoutButton
            planId={proPlan.id}
            planPeriod="month"
            for="organization"
            newSubscriptionRedirectUrl="/workflows"
          >
            Upgrade to Pro
          </CheckoutButton>
          <ul className={styles.features}>
            <li><Check aria-hidden="true" /> Everything in Free</li>
            <li><Check aria-hidden="true" /> Agent workflow steps</li>
            <li><Check aria-hidden="true" /> Browser session replay</li>
          </ul>
        </div>
      </article>
    </section>
  )
}
