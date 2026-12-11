"use client"

import { useState } from "react"
import { LogsPanel } from "./logs-panel"
import type { RunSelection } from "./logs-panel"
import { InspectorPanel } from "./inspector-panel"
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable"

export function ConsolePanel() {
  const [selected, setSelected] = useState<RunSelection>()

  // Toggling the active row clears it; selecting another row replaces it.
  function select(selection: RunSelection) {
    setSelected((current) => {
      const isSameStep =
        current?.kind === "step" &&
        selection.kind === "step" &&
        current.runId === selection.runId &&
        current.step.nodeId === selection.step.nodeId
      const isSameReplay =
        current?.kind === "replay" &&
        selection.kind === "replay" &&
        current.runId === selection.runId

      return isSameStep || isSameReplay ? undefined : selection
    })
  }
  return <div className="flex size-full min-h-0 flex-col">
    <div className="border-y border-border bg-card px-3 py-1.5 text-sm font-semibold">Logs</div>
    <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
      <ResizablePanel minSize="12rem">
        <LogsPanel onSelect={select} selected={selected} />
      </ResizablePanel>
      {selected && <>
        <ResizableHandle />
        <ResizablePanel minSize="12rem">
          <InspectorPanel selection={selected} />
        </ResizablePanel>
      </>}
    </ResizablePanelGroup>
  </div>
}
