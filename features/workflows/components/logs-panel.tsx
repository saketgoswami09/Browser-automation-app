"use client"

import prettyMs from "pretty-ms"
import { LockKeyhole } from "lucide-react"
import { useWorkflowRunsHistory } from "./workflow-runs-provider"
import { NodeIcon } from "./node-icon"
import type { RunStep } from "../tasks/run-workflow"
import type { NodeType } from "../nodes/node-registry"
import { cn } from "@/lib/utils"
import { useProPlan } from "@/features/workflows/hooks/use-pro-plan"

// A console selection is either one step or the recording for a whole run.
export type RunSelection =
  | { kind: "step"; runId: string; step: RunStep }
  | { kind: "replay"; runId: string; sessionId: string }

export function LogsPanel({
  onSelect,
  selected,
}: {
  onSelect: (selection: RunSelection) => void
  selected?: RunSelection
}) {
  const { runs } = useWorkflowRunsHistory()
  const { isLoaded, isPro, upgrade } = useProPlan()

  return (
    <div className="size-full overflow-auto p-2">
      {runs.map((run) => (
        <section key={run.id} className="mb-3">
          <h3 className="px-2 py-1 text-xs font-semibold text-muted-foreground">
            Run · {run.createdAt.toLocaleString()}
          </h3>
          {(
            (run.metadata?.steps as RunStep[] | undefined) ??
            run.output?.steps ??
            []
          ).map((step) => {
            const isLive = run.status === "QUEUED" || run.status === "EXECUTING"
            const isRunning = step.status === "running" && isLive
            const wasStopped = step.status === "running" && !isLive

            return (
              <button
                key={step.nodeId}
                onClick={() => onSelect({ kind: "step", runId: run.id, step })}
                className={cn(
                  "flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm hover:bg-muted",
                  selected?.kind === "step" &&
                    selected.runId === run.id &&
                    selected.step.nodeId === step.nodeId &&
                    "bg-muted"
                )}
              >
                <NodeIcon type={step.nodeType as NodeType} running={isRunning} />
                <span className="min-w-0 flex-1 truncate">{step.title}</span>
                {step.status === "failed" ? (
                  <span className="text-destructive">Failed</span>
                ) : step.status === "pending" ? (
                  <span className="text-muted-foreground/50">Pending</span>
                ) : wasStopped ? (
                  <span className="text-xs text-muted-foreground">Stopped</span>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    {prettyMs(step.durationMs ?? 0)}
                  </span>
                )}
              </button>
            )
          })}
          {run.status === "COMPLETED" && run.sessionId && (
            <button
              disabled={!isLoaded}
              title={!isPro ? "Upgrade to Pro to view replays" : "View replay"}
              aria-label={!isPro ? "Replay, Pro plan required" : "View replay"}
              onClick={() => {
                if (!isLoaded) return
                if (!isPro) {
                  upgrade()
                  return
                }

                onSelect({ kind: "replay", runId: run.id, sessionId: run.sessionId! })
              }}
              className={cn(
                "flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm hover:bg-muted disabled:cursor-wait",
                !isPro && "text-muted-foreground",
                selected?.kind === "replay" &&
                  selected.runId === run.id &&
                  "bg-muted"
              )}
            >
              {isPro ? (
                <span className="w-5 text-center text-muted-foreground" aria-hidden="true">
                  ▶
                </span>
              ) : (
                <LockKeyhole className="ml-1 size-3.5" aria-hidden="true" />
              )}
              <span className="min-w-0 flex-1 truncate">Replay</span>
              {!isPro && (
                <span className="rounded border border-border px-1 py-0.5 text-[10px] font-medium uppercase tracking-wide">
                  Pro
                </span>
              )}
            </button>
          )}
        </section>
      ))}
    </div>
  )
}
