import { SessionReplay } from "./session-replay"
import type { RunSelection } from "./logs-panel"

export function InspectorPanel({ selection }: { selection: RunSelection }) {
  if (selection.kind === "replay") {
    return (
      <section className="flex min-h-0 flex-1 flex-col border-l border-border">
        <header className="border-b border-border bg-card px-3 py-1.5 text-sm font-semibold">
          Replay
        </header>
        <div className="min-h-0 flex-1 overflow-auto p-3">
          <SessionReplay sessionId={selection.sessionId} />
        </div>
      </section>
    )
  }

  const { step } = selection
  const hasOutput = step.output !== undefined
  return (
    <section className="flex min-h-0 flex-1 flex-col border-l border-border">
      <header className="border-b border-border bg-card px-3 py-1.5 text-sm font-semibold">
        {step.title}
      </header>
      <div className="min-h-0 flex-1 overflow-auto p-3">
        {step.status === "failed" ? (
          <pre className="whitespace-pre-wrap break-words text-sm text-destructive">{step.error ?? "Step failed without an error message."}</pre>
        ) : hasOutput ? (
          <pre className="whitespace-pre-wrap break-words font-mono text-xs">{JSON.stringify(step.output, null, 2)}</pre>
        ) : (
          <p className="text-sm text-muted-foreground">This step has no output yet.</p>
        )}
      </div>
    </section>
  )
}
