import { useUpstreamConnections } from "../hooks/use-upstream-connections"
import { ReferencePreview } from "./reference-chip"
import { Handle, Position } from "@xyflow/react"
import { Check } from "lucide-react"

import {
  nodeRegistry,
  type StepNodeData,
} from "@/features/workflows/nodes/node-registry"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

export function StepNodeView({
  id,
  data,
  selected,
  isRunning,
  isFailed,
  isComplete,
  vertical = false,
  isConnectable,
}: {
  id: string
  data: StepNodeData
  selected?: boolean
  isRunning?: boolean
  isFailed?: boolean
  isComplete?: boolean
  vertical?: boolean
  isConnectable: boolean
}) {
  const { type, kind, title, values } = data
  const def = nodeRegistry[type]
  const Icon = def.icon
  const fields = def.fields.filter((field) => values[field.key])

  const connections = useUpstreamConnections(
    fields.some((field) => values[field.key].includes("{{")) ? id : undefined
  )

  // A trigger starts the flow and takes no input, so it has no target handle.
  const hasTarget = kind !== "trigger"

  return (
    <div
      aria-busy={isRunning}
      className={cn(
        "max-w-80 min-w-50 rounded-(--radius) border-2 border-border bg-card text-card-foreground",
        isRunning && "border-blue-500",
        isFailed && "border-destructive",
        isComplete && "border-emerald-500",
        selected &&
          !isRunning &&
          "ring-2 ring-ring ring-offset-2 ring-offset-background"
      )}
    >
      {hasTarget && (
        <Handle
          type="target"
          isConnectable={isConnectable}
          position={vertical ? Position.Top : Position.Left}
          style={vertical ? undefined : { transform: "translate(-100%, -50%)" }}
          className={
            vertical
              ? "size-5! rounded-full! border-2! border-card! bg-slate-500! dark:bg-slate-400!"
              : "h-3.5! w-1.5! min-w-0! rounded-l-xs! rounded-r-none! border-0! bg-border!"
          }
        />
      )}

      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <div
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-md",
            def.accent
          )}
        >
          {isRunning ? (
            <Spinner
              className={vertical ? "motion-reduce:animate-none" : undefined}
              aria-label={`Running ${title}`}
            />
          ) : (
            <Icon className="size-4" />
          )}
        </div>
        <span className="text-sm font-semibold">{title}</span>
        {isComplete && (
          <Check
            className="ml-auto size-4 text-emerald-700 dark:text-emerald-300"
            aria-label="Completed"
          />
        )}
      </div>

      {fields.length > 0 && (
        <>
          <div className="border-t border-border" />
          <div className="flex flex-col gap-1.5 px-3 py-2.5">
            {fields.map((field) => (
              <div
                key={field.key}
                className="flex items-center justify-between gap-4 text-xs"
              >
                <span className="shrink-0 text-muted-foreground">
                  {field.label}
                </span>
                <span className="truncate font-medium">
                  <ReferencePreview value={values[field.key]} connections={connections} />
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      <Handle
        type="source"
        isConnectable={isConnectable}
        position={vertical ? Position.Bottom : Position.Right}
        style={vertical ? undefined : { transform: "translate(100%, -50%)" }}
        className={
          vertical
            ? "size-5! rounded-full! border-2! border-card! bg-slate-500! dark:bg-slate-400!"
            : "h-3.5! w-1.5! min-w-0! rounded-l-none! rounded-r-xs! border-0! bg-border!"
        }
      />
    </div>
  )
}
