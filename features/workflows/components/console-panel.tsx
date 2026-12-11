"use client"

import { useState } from "react"
import type { RunStep } from "../tasks/run-workflow"
import { LogsPanel } from "./logs-panel"
import { InspectorPanel } from "./inspector-panel"
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable"

export function ConsolePanel() {
  const [selected, setSelected] = useState<{ runId: string; step: RunStep }>()
  function select(runId: string, step: RunStep) {
    setSelected((current) => current?.runId === runId && current.step.nodeId === step.nodeId ? undefined : { runId, step })
  }
  return <div className="flex size-full min-h-0 flex-col">
    <div className="border-y border-border bg-card px-3 py-1.5 text-sm font-semibold">Logs</div>
    <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
      <ResizablePanel minSize="12rem">
        <LogsPanel onSelect={select} selected={selected && { runId: selected.runId, nodeId: selected.step.nodeId }} />
      </ResizablePanel>
      {selected && <>
        <ResizableHandle />
        <ResizablePanel minSize="12rem">
          <InspectorPanel step={selected.step} />
        </ResizablePanel>
      </>}
    </ResizablePanelGroup>
  </div>
}
