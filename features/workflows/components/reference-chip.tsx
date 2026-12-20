import { Link2Off, X } from "lucide-react"
import type { UpstreamConnection } from "../hooks/use-upstream-connections"
import { PLACEHOLDER } from "../lib/interpolate"
import { nodeRegistry } from "../nodes/node-registry"
import { cn } from "@/lib/utils"

export function references(text: string, connections: UpstreamConnection[]) {
  return Array.from(text.matchAll(PLACEHOLDER), (match) => {
    const expression = match[1].trim()
    const source = connections.find(
      ({ expression: path }) =>
        expression === path ||
        expression.startsWith(path + ".") ||
        expression.startsWith(path + "[")
    )
    const suffix = source && expression.slice(source.expression.length)
    return {
      from: match.index,
      to: match.index + match[0].length,
      connection:
        source && suffix ? { ...source, label: source.label + suffix } : source,
    }
  })
}

export function ReferenceChip({
  connection,
  onRemove,
}: {
  connection?: UpstreamConnection
  onRemove?: () => void
}) {
  const def = connection && nodeRegistry[connection.nodeType]
  const Icon = def?.icon ?? Link2Off
  const label = connection?.label ?? "Unavailable reference"

  return (
    <span
      title={label}
      aria-label={label}
      className={cn(
        "relative inline-flex max-w-full items-center gap-1 overflow-hidden rounded-md border px-1 align-middle text-xs font-medium whitespace-nowrap",
        onRemove ? "h-6" : "h-4 text-[11px]",
        !def && "border-destructive/40 bg-destructive/10 text-destructive"
      )}
    >
      {def && (
        <span className={cn("absolute inset-0 opacity-10", def.accent)} />
      )}
      <span className={cn("rounded-sm p-px", def?.accent)}>
        <Icon className="size-3" />
      </span>
      <span className="truncate">
        {onRemove ? label : (connection?.title ?? label)}
      </span>
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${label}`}
          className="relative shrink-0 rounded hover:bg-foreground/10"
          onMouseDown={(event) => event.preventDefault()}
          onClick={onRemove}
        >
          <X className="size-3.5" />
        </button>
      )}
    </span>
  )
}

export function ReferencePreview({
  value,
  connections,
}: {
  value: string
  connections: UpstreamConnection[]
}) {
  const parts: React.ReactNode[] = []
  let cursor = 0
  for (const { from, to, connection } of references(value, connections)) {
    parts.push(
      value.slice(cursor, from),
      <ReferenceChip key={from} connection={connection} />
    )
    cursor = to
  }
  return (
    <>
      {parts}
      {value.slice(cursor)}
    </>
  )
}
