"use client"

import { useEffect, useRef, type ReactNode } from "react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

import styles from "./landing.module.css"

gsap.registerPlugin(ScrollTrigger)

export function LandingTablet({ children }: { children: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null)
  const tabletRef = useRef<HTMLDivElement>(null)
  const veilRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    const tablet = tabletRef.current
    const veil = veilRef.current
    if (!section || !tablet || !veil) return

    const media = gsap.matchMedia()
    media.add(
      {
        motion: "(prefers-reduced-motion: no-preference)",
        compact: "(max-width: 600px)",
      },
      ({ conditions }) => {
        if (!conditions?.motion) return

        gsap
          .timeline({
            defaults: { ease: "none", duration: 1 },
            scrollTrigger: {
              trigger: section,
              start: "top bottom",
              end: "top 44%",
              scrub: 0.25,
            },
          })
          .fromTo(
            tablet,
            { scale: conditions.compact ? 0.86 : 0.76, y: 12, opacity: 0.62 },
            { scale: 1, y: 0, opacity: 1 },
            0
          )
          .fromTo(veil, { autoAlpha: 1 }, { autoAlpha: 0 }, 0)
      }
    )

    return () => media.revert()
  }, [])

  return (
    <section
      ref={sectionRef}
      className={styles.tablet}
      aria-label="Workflow preview"
    >
      <div ref={tabletRef} className={styles.tabletFrame}>
        <div className={styles.tabletScreen}>
          {children}
          <div ref={veilRef} className={styles.tabletVeil} aria-hidden="true" />
        </div>
      </div>
    </section>
  )
}
