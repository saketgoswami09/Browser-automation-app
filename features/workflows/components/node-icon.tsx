import { LoaderCircle } from "lucide-react"

import { cn } from "@/lib/utils"
import { nodeRegistry, type NodeType } from "@/features/workflows/nodes/node-registry"

export function NodeIcon({
  type,
  className,
  running = false,
}: {
  type: NodeType
  className?: string
  running?: boolean
}) {
  const def = nodeRegistry[type] ?? nodeRegistry.start
  const Icon = def.icon
  return (
    <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-md", def.accent, className)}>
      {running ? <LoaderCircle className="size-3.5 animate-spin" /> : <Icon className="size-3.5" />}
    </span>
  )
}
