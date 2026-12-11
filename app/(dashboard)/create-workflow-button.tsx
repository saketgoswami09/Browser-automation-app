"use client"

import { useTransition } from "react"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { createWorkflowAction } from "@/features/workflows/actions"
import { generateSlug } from "@/features/workflows/lib/generate-slug"

export function CreateWorkflowButton() {
  const [isPending, startTransition] = useTransition()

  return (
    <Button
      size="lg"
      disabled={isPending}
      className="mt-7 h-12 gap-2.5 rounded-lg px-5 text-lg font-medium"
      onClick={() => {
        startTransition(async () => {
          await createWorkflowAction(generateSlug())
        })
      }}
    >
      <Plus className="size-5" aria-hidden="true" />
      New workflow
    </Button>
  )
}
