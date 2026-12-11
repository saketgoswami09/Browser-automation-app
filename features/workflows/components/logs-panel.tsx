"use client"

import prettyMs from "pretty-ms"
import { useWorkflowRunsHistory } from "./workflow-runs-provider"
import { NodeIcon } from "./node-icon"
import type { RunStep } from "../tasks/run-workflow"
import type { NodeType } from "../nodes/node-registry"
import { cn } from "@/lib/utils"

export function LogsPanel({
  onSelect,
  selected,
}: {
  onSelect: (runId: string, step: RunStep) => void
  selected?: { runId: string; nodeId: string }
}) {
  const { runs } = useWorkflowRunsHistory()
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
          ).map((step) => (
            <button
              key={step.nodeId}
              onClick={() => onSelect(run.id, step)}
              className={cn(
                "flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm hover:bg-muted",
                selected?.runId === run.id &&
                  selected.nodeId === step.nodeId &&
                  "bg-muted"
              )}
            >
              <NodeIcon type={step.nodeType as NodeType} running={step.status === "running"} />
              <span className="min-w-0 flex-1 truncate">{step.title}</span>
              {step.status === "failed" ? (
                <span className="text-destructive">Failed</span>
              ) : step.status === "pending" ? (
                <span className="text-muted-foreground/50">Pending</span>
              ) : (
                <span className="text-xs text-muted-foreground">
                  {prettyMs(step.durationMs ?? 0)}
                </span>
              )}
            </button>
          ))}
        </section>
      ))}
    </div>
  )
}
