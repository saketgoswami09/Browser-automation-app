"use client"

import { useEffect, useRef } from "react"
import gsap from "gsap"

export function LandingNavEffects() {
  const markerRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const nav = markerRef.current?.parentElement
    if (!nav) return

    const context = gsap.context(() => {}, nav)
    const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>("a"))
    const logo = nav.querySelector<HTMLAnchorElement>("[data-nav-logo]")
    const logoText = logo?.querySelector<HTMLElement>("[data-logo-hover-text]")
    if (logoText) gsap.set(logoText, { autoAlpha: 0, x: -12 })

    const animateLogoText = (visible: boolean) => {
      if (!logoText) return
      gsap.to(logoText, {
        autoAlpha: visible ? 1 : 0,
        x: visible ? 0 : -12,
        duration: visible ? 0.28 : 0.16,
        ease: "power2.out",
        overwrite: "auto",
      })
    }
    const animateLink = (link: HTMLAnchorElement, active: boolean) => {
      gsap.to(link, {
        y: active ? -2 : 0,
        scale: active ? 1.035 : 1,
        duration: active ? 0.18 : 0.22,
        ease: "power2.out",
        overwrite: "auto",
      })
    }
    const cleanups = links.map((link) => {
      const onEnter = () => {
        animateLink(link, true)
      }
      const onLeave = () => animateLink(link, false)
      link.addEventListener("mouseenter", onEnter)
      link.addEventListener("mouseleave", onLeave)
      link.addEventListener("focus", onEnter)
      link.addEventListener("blur", onLeave)

      return () => {
        link.removeEventListener("mouseenter", onEnter)
        link.removeEventListener("mouseleave", onLeave)
        link.removeEventListener("focus", onEnter)
        link.removeEventListener("blur", onLeave)
      }
    })
    const showLogoText = () => animateLogoText(true)
    const hideLogoText = () => animateLogoText(false)
    logo?.addEventListener("mouseenter", showLogoText)
    logo?.addEventListener("mouseleave", hideLogoText)
    logo?.addEventListener("focus", showLogoText)
    logo?.addEventListener("blur", hideLogoText)

    return () => {
      cleanups.forEach((cleanup) => cleanup())
      logo?.removeEventListener("mouseenter", showLogoText)
      logo?.removeEventListener("mouseleave", hideLogoText)
      logo?.removeEventListener("focus", showLogoText)
      logo?.removeEventListener("blur", hideLogoText)
      gsap.killTweensOf(links)
      if (logoText) gsap.killTweensOf(logoText)
      context.revert()
    }
  }, [])

  return <span ref={markerRef} hidden />
}
