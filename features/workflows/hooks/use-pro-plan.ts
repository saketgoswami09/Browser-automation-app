"use client"

import { useCallback } from "react"
import { useAuth } from "@clerk/nextjs"
import { useRouter } from "next/navigation"

export function useProPlan() {
  const { has, isLoaded, orgId } = useAuth()
  const router = useRouter()

  const upgrade = useCallback(() => {
    router.push("/pricing")
  }, [router])

  return {
    isLoaded,
    isPro: Boolean(isLoaded && orgId && has?.({ plan: "org:pro" })),
    upgrade,
  }
}
