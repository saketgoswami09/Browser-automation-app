"use client"

import { useEffect, useRef, useState } from "react"
import {
  Background,
  BackgroundVariant,
  Handle,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  type NodeTypes,
} from "@xyflow/react"

import { useThemeState } from "@/components/theme-provider"
import { NodeIcon } from "@/features/workflows/components/node-icon"
import {
  nodeRegistry,
  type NodeType,
} from "@/features/workflows/nodes/node-registry"

import styles from "./workflow-example.module.css"

import "@xyflow/react/dist/style.css"

type ExampleStep = { type: NodeType; detail: string }
type ExampleNode = Node<ExampleStep, "exampleStep">

const start: ExampleStep = { type: "start", detail: "Find film showtimes" }
const open: ExampleStep = { type: "open-url", detail: "Open cinema listings" }
const extracts: ExampleStep[] = [
  { type: "extract", detail: "Read showtimes" },
  { type: "extract", detail: "Read theatre names" },
  { type: "extract", detail: "Read film languages" },
]
const email: ExampleStep = { type: "send-email", detail: "Email the shortlist" }

const nodeWidth = 140
const nodeHeight = 64
const columnStep = 179
const rowStep = 92
const layoutWidth = columnStep * 3 + nodeWidth
const layoutHeight = rowStep * 2 + nodeHeight
const graphHeight = 342

function StepCard({ step }: { step: ExampleStep }) {
  return (
    <div className={styles.card}>
      <div className={styles.cardTitle}>
        <NodeIcon type={step.type} className="size-5" />
        <span>{nodeRegistry[step.type].label}</span>
      </div>
      <p>{step.detail}</p>
    </div>
  )
}

function FlowStep({ data }: NodeProps<ExampleNode>) {
  return (
    <>
      {data.type !== "start" && (
        <Handle
          type="target"
          position={Position.Left}
          isConnectable={false}
          className={styles.port}
        />
      )}
      <StepCard step={data} />
      {data.type !== "send-email" && (
        <Handle
          type="source"
          position={Position.Right}
          isConnectable={false}
          className={styles.port}
        />
      )}
    </>
  )
}

const nodeTypes: NodeTypes = { exampleStep: FlowStep }

function makeNode(
  id: string,
  data: ExampleStep,
  x: number,
  y: number
): ExampleNode {
  return {
    id,
    type: "exampleStep",
    data,
    position: { x, y },
    width: nodeWidth,
    height: nodeHeight,
    handles: [
      ...(data.type === "start"
        ? []
        : [
            {
              type: "target" as const,
              position: Position.Left,
              x: 0,
              y: nodeHeight / 2,
            },
          ]),
      ...(data.type === "send-email"
        ? []
        : [
            {
              type: "source" as const,
              position: Position.Right,
              x: nodeWidth,
              y: nodeHeight / 2,
            },
          ]),
    ],
  }
}

const extractionNodes = extracts.map((step, index) =>
  makeNode(`extract-${index}`, step, columnStep * 2, index * rowStep)
)
const nodes = [
  makeNode("start", start, 0, rowStep - 45),
  makeNode("open", open, columnStep, rowStep),
  ...extractionNodes,
  makeNode("email", email, columnStep * 3, rowStep),
]

function makeEdge(source: string, target: string): Edge {
  return { id: `${source}-${target}`, source, target, animated: true }
}

const edges = [
  makeEdge("start", "open"),
  ...extractionNodes.flatMap(({ id }) => [
    makeEdge("open", id),
    makeEdge(id, "email"),
  ]),
]

export function WorkflowExample({
  headingClassName,
}: {
  headingClassName: string
}) {
  const { isDark } = useThemeState()
  const graphRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(layoutWidth + 32)

  useEffect(() => {
    const graph = graphRef.current
    if (!graph) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setWidth(entry.contentRect.width)
    })
    observer.observe(graph)
    return () => observer.disconnect()
  }, [])

  const zoom = Math.min(1, (width - 32) / layoutWidth)
  const viewport = {
    x: (width - layoutWidth * zoom) / 2,
    y: (graphHeight - layoutHeight * zoom) / 2,
    zoom,
  }

  return (
    <section id="demo" className={styles.section} aria-labelledby="demo-title">
      <header className={styles.heading}>
        <h2 id="demo-title" className={headingClassName}>
          Example workflow
        </h2>
        <p>
          Open a cinema listing, extract showtimes, theatres, and languages,
          then email the shortlist.
        </p>
      </header>

      <div
        ref={graphRef}
        className={styles.graph}
        role="region"
        aria-label="Film showtime workflow diagram"
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          width={width}
          height={graphHeight}
          defaultViewport={viewport}
          viewport={viewport}
          colorMode={isDark ? "dark" : "light"}
          nodesDraggable={false}
          nodesConnectable={false}
          nodesFocusable={false}
          edgesFocusable={false}
          elementsSelectable={false}
          panOnDrag={false}
          zoomOnScroll={false}
          zoomOnPinch={false}
          zoomOnDoubleClick={false}
          preventScrolling={false}
        >
          <Background
            variant={BackgroundVariant.Lines}
            gap={24}
            color="var(--example-grid)"
          />
        </ReactFlow>
      </div>

      <ol className={styles.mobileFlow}>
        <li>
          <StepCard step={start} />
        </li>
        <li>
          <StepCard step={open} />
        </li>
        <li>
          <ul className={styles.branches} aria-label="Extracted fields">
            {extracts.map((step) => (
              <li key={step.detail}>
                <StepCard step={step} />
              </li>
            ))}
          </ul>
        </li>
        <li>
          <StepCard step={email} />
        </li>
      </ol>
    </section>
  )
}
