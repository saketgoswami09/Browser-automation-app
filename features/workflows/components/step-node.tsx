import { memo } from "react"
import type { NodeProps } from "@xyflow/react"

import { StepNodeView } from "@/features/workflows/components/step-node-view"
import { useLatestRunSteps } from "@/features/workflows/components/workflow-runs-provider"
import type { StepNodeType } from "@/features/workflows/nodes/node-registry"

function StepNodeComponent({ id, ...props }: NodeProps<StepNodeType>) {
  const { steps, isLive } = useLatestRunSteps()
  const status = steps.find((step) => step.nodeId === id)?.status

  return (
    <StepNodeView
      id={id}
      {...props}
      isRunning={status === "running" && isLive}
      isFailed={status === "failed"}
    />
  )
}

export const StepNode = memo(StepNodeComponent)
