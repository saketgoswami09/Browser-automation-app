import { Show } from "@clerk/nextjs"
import { UserRound } from "lucide-react"
import type { Metadata } from "next"
import localFont from "next/font/local"
import Image from "next/image"
import Link from "next/link"
import { Suspense } from "react"

import { LandingOrbits } from "./landing-orbits"
import { LandingNavEffects } from "./landing-nav-effects"
import { LandingTablet } from "./landing-tablet"
import { LandingThemeToggle } from "./landing-theme-toggle"
import { LandingUserButton } from "./landing-user-button"
import { WorkflowExample } from "./workflow-example"
import styles from "./landing.module.css"

const gemunuLibre = localFont({
  src: [
    { path: "../public/fonts/gemunu-libre.regular.ttf", weight: "400" },
    { path: "../public/fonts/gemunu-libre.semibold.ttf", weight: "600" },
    { path: "../public/fonts/gemunu-libre.bold.ttf", weight: "700" },
    { path: "../public/fonts/gemunu-libre.extrabold.ttf", weight: "800" },
  ],
})

export const metadata: Metadata = {
  title: "Relaya | Build browser workflows together",
  description:
    "Connect browser actions, extract page data, and run workflows in a remote browser.",
}

export default function LandingPage() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <nav className={styles.nav} aria-label="Main navigation">
          <Link href="/" className={styles.brand} data-nav-logo>
            <Image src="/logo.svg" alt="Relaya home" width={40} height={32} />
            <span className={styles.logoHoverText} data-logo-hover-text>
              How it works
            </span>
          </Link>
          
          <div className={styles.navEnd}>
            <Link href="/pricing" prefetch={false}>
              Pricing
            </Link>
            <a href="#demo">Demo</a>
            <LandingThemeToggle />
            <Suspense fallback={<div className={styles.account} />}>
              <div className={styles.account}>
                <Show
                  when="signed-in"
                  fallback={
                    <Link
                      className={styles.signIn}
                      href="/sign-in?redirect_url=%2Fworkflows"
                      aria-label="Sign in"
                    >
                      <UserRound size={20} aria-hidden="true" />
                    </Link>
                  }
                >
                  <LandingUserButton />
                </Show>
              </div>
            </Suspense>
          </div>
          <LandingNavEffects />
        </nav>
      </header>

      <main className={styles.main}>
        <section className={styles.hero} aria-labelledby="hero-title">
          <h1 id="hero-title" className={`${styles.title} ${gemunuLibre.className}`}>
            <span className={styles.titleFirstLine}>Build browser</span>{" "}
            <span className={styles.titleLastLine}>
              workflows together
              <LandingOrbits />
            </span>
          </h1>
          <p className={styles.description}>
            Connect browser actions, extract page data,
            <br className={styles.descriptionBreak} /> and run workflows in a remote browser.
          </p>

          <div className={styles.actions}>
            <Suspense fallback={<span className={styles.primary}>Join for free</span>}>
              <Show
                when="signed-in"
                fallback={
                  <Link className={styles.primary} href="/sign-up?redirect_url=%2Fworkflows">
                    Join for free
                  </Link>
                }
              >
                <Link className={styles.primary} href="/workflows" prefetch={false}>
                  Open workspace
                </Link>
              </Show>
            </Suspense>
            <Link className={styles.secondary} href="/pricing" prefetch={false}>
              See Plans
            </Link>
          </div>
        </section>

        <LandingTablet>
          <div className={styles.promptRow}>
            <Image src="/logo.svg" alt="" width={25} height={18} />
            <p className={styles.prompt}>
              Find showtimes for a film and email me a shortlist.
            </p>
          </div>
          <div className={styles.tabletDemo}>
          <WorkflowExample headingClassName={gemunuLibre.className} />
          </div>
        </LandingTablet>

        <section id="how-it-works" className={styles.explanation}>
          <h2>How it works</h2>
          <p>
            Connect browser tasks on a shared canvas, describe what each step
            should do in plain language, and run the workflow in a remote browser.
          </p>
        </section>
      </main>
    </div>
  )
}
