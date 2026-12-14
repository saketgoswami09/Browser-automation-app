"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import { flushSync } from "react-dom"
import Image from "next/image"
import gsap from "gsap"
import { MotionPathPlugin } from "gsap/MotionPathPlugin"
import { MousePointer2 } from "lucide-react"

import styles from "./landing.module.css"

gsap.registerPlugin(MotionPathPlugin)

const orbitSides = ["left", "right"] as const
type OrbitSide = (typeof orbitSides)[number]

const markerProgress = [0.12, 0.36, 0.84] as const
const restingAngles = { left: [35, 0, 315], right: [130, 155, 220] } as const
const orbitClasses = { left: styles.leftOrbit, right: styles.rightOrbit }

const appIcons = {
  bookMyShow: {
    src: "/icons/bookmyshow-transparent-icon-free-png%201.png",
    scale: 1,
  },
  google: { src: "/icons/google.svg", scale: 0.6 },
  photos: { src: "/icons/photos.svg", scale: 0.68 },
  ads: { src: "/icons/google-adwords.svg", scale: 0.6 },
  openAI: { src: "/icons/openai-orbit.png", scale: 1 },
  gmail: { src: "/icons/gamil.png", scale: 1 },
  relaya: { src: "/logo.svg", scale: 0.67 },
}

type Stop = { app: keyof typeof appIcons; label: string }
type OrbitStops = readonly [Stop, Stop, Stop]

const workflows = [
  {
    left: [
      { app: "bookMyShow", label: "Open listings" },
      { app: "google", label: "Read showtimes" },
      { app: "photos", label: "Read theatres" },
    ],
    right: [
      { app: "ads", label: "Read languages" },
      { app: "openAI", label: "Prepare email" },
      { app: "gmail", label: "Email shortlist" },
    ],
  },
  {
    left: [
      { app: "google", label: "Find products" },
      { app: "ads", label: "Open a listing" },
      { app: "openAI", label: "Compare prices" },
    ],
    right: [
      { app: "photos", label: "Read product info" },
      { app: "gmail", label: "Draft summary" },
      { app: "relaya", label: "Email results" },
    ],
  },
] as const satisfies readonly Record<OrbitSide, OrbitStops>[]

function visibleArc(bounds: DOMRect, side: OrbitSide, padding: number) {
  const radius = bounds.width / 2
  if (!Number.isFinite(radius) || radius <= 0 || !Number.isFinite(padding)) {
    return
  }

  const centerX = bounds.left + radius
  const centerY = bounds.top + window.scrollY + radius
  const viewportWidth = document.documentElement.clientWidth
  const viewportHeight = document.documentElement.clientHeight
  const distanceToSide = side === "left" ? -centerX : centerX - viewportWidth
  const sideLimit = Math.acos(
    gsap.utils.clamp(-1, 1, (distanceToSide - padding) / radius)
  )

  // Clip to the first screen as well as the side edge. On very short screens,
  // the hero may start below the fold, so use the side edges in that case.
  const top = (-padding - centerY) / radius
  const bottom = (viewportHeight + padding - centerY) / radius
  const upper =
    top > -1 ? Math.max(-sideLimit, Math.asin(Math.min(1, top))) : -sideLimit
  const lower =
    bottom < 1
      ? Math.min(sideLimit, Math.asin(Math.max(-1, bottom)))
      : sideLimit
  const start = lower > upper ? lower : sideLimit
  const end = lower > upper ? upper : -sideLimit
  if (!Number.isFinite(start) || !Number.isFinite(end)) return

  const direction = side === "left" ? 1 : -1
  const point = (angle: number) =>
    `${50 + direction * 50 * Math.cos(angle)},${50 + 50 * Math.sin(angle)}`
  const path = `M${point(start)} A50,50 0 ${start - end > Math.PI ? 1 : 0} ${side === "left" ? 0 : 1} ${point(end)}`

  return { start, end, path }
}

function Orbit({ side, stops }: { side: OrbitSide; stops: OrbitStops }) {
  return (
    <span className={orbitClasses[side]} data-orbit={side}>
      <span className={styles.cursorTrack}>
        <MousePointer2 className={styles.cursor} />
      </span>
      {stops.map(({ app, label }, index) => {
        const { src, scale } = appIcons[app]

        return (
          <span
            key={index}
            className={styles.orbitIcon}
            style={
              {
                "--marker-angle": restingAngles[side][index],
                "--marker-image-scale": scale,
              } as CSSProperties
            }
          >
            <span className={styles.orbitIconContent}>
              <Image src={src} alt="" width={48} height={48} loading="eager" />
            </span>
            <span className={styles.orbitStatus}>{label}</span>
          </span>
        )
      })}
    </span>
  )
}

export function LandingOrbits() {
  const rootRef = useRef<HTMLSpanElement>(null)
  const [workflowIndex, setWorkflowIndex] = useState(0)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const orbits = orbitSides.flatMap((side) => {
      const orbit = root.querySelector<HTMLElement>(`[data-orbit="${side}"]`)
      const cursor = orbit?.querySelector<HTMLElement>(`.${styles.cursorTrack}`)
      const cursorIcon = cursor?.querySelector<SVGSVGElement>(`.${styles.cursor}`)
      if (!orbit || !cursor || !cursorIcon) return []

      return [
        {
          side,
          orbit,
          cursor,
          cursorIcon,
          markers: Array.from(orbit.querySelectorAll(`.${styles.orbitIcon}`)),
          icons: Array.from(
            orbit.querySelectorAll(`.${styles.orbitIconContent}`)
          ),
          badges: Array.from(orbit.querySelectorAll(`.${styles.orbitStatus}`)),
        },
      ]
    })

    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)")
    let animation: gsap.Context | undefined
    let lap: gsap.core.Timeline | undefined

    const updateOrbits = () => {
      const previousProgress = motion.matches ? lap?.progress() : undefined
      animation?.revert()
      lap = undefined

      animation = gsap.context(() => {
        // Both cursors wrap together so the six markers always show one example.
        const lapDuration = 10
        const flipDuration = 0.24
        const flipOut = lapDuration - flipDuration
        const loop = motion.matches
          ? gsap.timeline({
              repeat: -1,
              onRepeat: () => {
                // Swap the artwork edge-on, before the next face turns into view.
                flushSync(() => {
                  setWorkflowIndex((index) => (index + 1) % workflows.length)
                })
              },
            })
          : undefined
        lap = loop

        for (const { side, orbit, cursor, cursorIcon, markers, icons, badges } of orbits) {
          const bounds = orbit.getBoundingClientRect()
          // Keep labels inside the viewport while each cursor continues offscreen.
          const markerArc = visibleArc(bounds, side, -52)
          if (!markerArc) continue

          const angles = markerProgress.map(
            (progress) =>
              markerArc.start - (markerArc.start - markerArc.end) * progress
          )
          markers.forEach((marker, index) => {
            const degrees = (angles[index] * 180) / Math.PI
            gsap.set(marker, {
              "--marker-angle": side === "left" ? degrees : 180 - degrees,
            })
          })
          if (!loop) continue

          const cursorSize = Number.parseFloat(getComputedStyle(cursorIcon).width)
          const cursorArc = visibleArc(bounds, side, cursorSize / Math.SQRT2)
          if (!cursorArc) continue

          const { start, end, path } = cursorArc
          const sweep = start - end
          if (sweep <= 0) continue
          gsap.set(cursor, { left: 0, top: 0 })
          const cursorMotion = {
            path,
            unitX: "%",
            unitY: "%",
            autoRotate: 135,
            resolution: 24,
          }

          loop
            .to(
              cursor,
              { duration: lapDuration, ease: "none", motionPath: cursorMotion },
              0
            )
            .set(badges, { autoAlpha: 0, y: 3 }, 0)
            .fromTo(
              icons,
              { rotationY: -90, opacity: 0.2 },
              {
                rotationY: 0,
                opacity: 1,
                duration: flipDuration,
                ease: "power1.out",
              },
              0
            )
            .to(
              icons,
              {
                rotationY: 90,
                opacity: 0.2,
                duration: flipDuration,
                ease: "power1.in",
              },
              flipOut
            )
            .to(
              badges,
              { autoAlpha: 0, duration: flipDuration, ease: "power1.out" },
              flipOut
            )

          angles.forEach((angle, index) => {
            const arrival = gsap.utils.clamp(
              0,
              lapDuration,
              ((start - angle) / sweep) * lapDuration
            )
            const wiggle = Math.min(0.4, flipOut - arrival)
            if (wiggle <= 0) return

            const icon = icons[index]
            loop
              .to(
                badges[index],
                {
                  autoAlpha: 1,
                  y: 0,
                  duration: wiggle * 0.5,
                  ease: "power1.out",
                },
                arrival
              )
              .to(
                icon,
                { rotation: 7, duration: wiggle * 0.27, ease: "power1.out" },
                arrival
              )
              .to(
                icon,
                { rotation: -4, duration: wiggle * 0.32, ease: "sine.inOut" },
                ">"
              )
              .to(
                icon,
                { rotation: 0, duration: wiggle * 0.41, ease: "sine.out" },
                ">"
              )
          })
        }

        loop?.progress(previousProgress ?? 0, true)
      }, root)
    }

    const observer = new ResizeObserver(updateOrbits)
    orbits.forEach(({ orbit, cursorIcon }) => {
      observer.observe(orbit)
      observer.observe(cursorIcon)
    })
    if (root.parentElement) observer.observe(root.parentElement)
    window.addEventListener("resize", updateOrbits)
    motion.addEventListener("change", updateOrbits)
    updateOrbits()

    return () => {
      observer.disconnect()
      window.removeEventListener("resize", updateOrbits)
      motion.removeEventListener("change", updateOrbits)
      animation?.revert()
    }
  }, [])

  return (
    <span ref={rootRef} className={styles.orbits} aria-hidden="true">
      {orbitSides.map((side) => (
        <Orbit key={side} side={side} stops={workflows[workflowIndex][side]} />
      ))}
    </span>
  )
}
