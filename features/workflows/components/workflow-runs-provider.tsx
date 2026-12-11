"use client"

import { createContext, useContext, useMemo } from "react"
import { useRealtimeRunsWithTag } from "@trigger.dev/react-hooks"

import type { RunStep, runWorkflowTask } from "@/features/workflows/tasks/run-workflow"

type WorkflowRun = ReturnType<
  typeof useRealtimeRunsWithTag<typeof runWorkflowTask>
>["runs"][number]

type WorkflowRunWithSessionId = WorkflowRun & { sessionId?: string }

interface WorkflowRunsContextValue {
  runs: WorkflowRunWithSessionId[]
  error?: Error
}

// Consumers such as a run console can use this hook to read the full history,
// including each run's live metadata, final output, and task-level error.
export function useWorkflowRunsHistory(): WorkflowRunsContextValue {
  const ctx = useContext(WorkflowRunsContext)
  if (!ctx) return { runs: [], error: undefined }
  return ctx
}

const WorkflowRunsContext = createContext<WorkflowRunsContextValue | null>(null)

interface WorkflowRunsProviderProps {
  workflowId: string
  // A Public Access Token scoped to read this workflow's runs, minted on the
  // server (auth.createPublicToken) and handed down as a prop.
  accessToken: string
  children: React.ReactNode
}

// One shared realtime subscription to every run tagged workflow:<id>. Any
// component on the canvas reads it through the hooks below instead of opening
// its own socket.
export function WorkflowRunsProvider({
  workflowId,
  accessToken,
  children,
}: WorkflowRunsProviderProps) {
  const { runs, error } = useRealtimeRunsWithTag<typeof runWorkflowTask>(
    `workflow:${workflowId}`,
    { accessToken }
  )

  const value = useMemo<WorkflowRunsContextValue>(
    () => ({
      // The recording becomes available after the browser session closes, so
      // expose the session ID from final task output instead of live metadata.
      runs: runs.map((run) => ({ ...run, sessionId: run.output?.sessionId })),
      error,
    }),
    [runs, error]
  )

  return (
    <WorkflowRunsContext.Provider value={value}>
      {children}
    </WorkflowRunsContext.Provider>
  )
}

function useWorkflowRuns() {
  return useWorkflowRunsHistory()
}

interface LatestRunSteps {
  steps: RunStep[]
  runId?: string
  // True while the latest run is queued or executing — i.e. still producing steps.
  isLive: boolean
}

// The steps of the most recent run, plus whether it's still going. Prefer the
// run's final output steps (guaranteed once it succeeds) and fall back to the
// live metadata steps the task publishes while it runs.
export function useLatestRunSteps(): LatestRunSteps {
  const { runs } = useWorkflowRuns()

  return useMemo<LatestRunSteps>(() => {
    const latest = runs.reduce<WorkflowRun | undefined>((newest, run) => {
      if (!newest || run.createdAt > newest.createdAt) return run
      return newest
    }, undefined)

    if (!latest) return { steps: [], isLive: false }

    const isLive = latest.status === "QUEUED" || latest.status === "EXECUTING"
    const metadataSteps = latest.metadata?.steps as RunStep[] | undefined
    const steps = latest.output?.steps ?? metadataSteps ?? []

    return { steps, isLive, runId: isLive ? latest.id : undefined }
  }, [runs])
}
