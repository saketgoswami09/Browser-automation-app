import type { Node } from "@xyflow/react"
import { Globe, Mail, MousePointerClick, type LucideIcon } from "lucide-react"

export type StepNodeKind = "trigger" | "action"

// One editable field on a node, rendered as an input in the inspector later.
export type NodeField = {
  key: string
  label: string
  placeholder?: string
  // Render as a multi-line textarea instead of a single-line input.
  multiline?: boolean
  required?: boolean
}

export type NodeOutput = {
  path: string
  label: string
}

// A node type's manifest entry. Add a node by adding an entry to nodeRegistry.
export type NodeDefinition = {
  type: string
  kind: StepNodeKind
  label: string
  icon: LucideIcon
  accent: string // Tailwind classes for the icon chip color
  fields: NodeField[]
  outputs: NodeOutput[]
}

export const nodeRegistry = {
  start: {
    type: "start",
    kind: "trigger",
    label: "Start",
    icon: MousePointerClick,
    accent: "bg-blue-500 text-white",
    fields: [],
    outputs: [],
  },
  "open-url": {
    type: "open-url",
    kind: "action",
    label: "Open URL",
    icon: Globe,
    accent: "bg-emerald-500 text-white",
    fields: [
      { key: "url", label: "URL", placeholder: "https://youtube.com", required: true },
    ],
    outputs: [
      { path: "url", label: "URL" },
      { path: "title", label: "Title" },
    ],
  },
  "send-email": {
    type: "send-email",
    kind: "action",
    label: "Send Email",
    icon: Mail,
    accent: "bg-sky-500 text-white",
    fields: [
      { key: "to", label: "To", placeholder: "person@example.com", required: true },
      { key: "subject", label: "Subject", placeholder: "Email subject", required: true },
      { key: "body", label: "Body", placeholder: "Write your email…", multiline: true, required: true },
    ],
    outputs: [{ path: "id", label: "Email ID" }],
  },
  act: {
    type: "act",
    kind: "action",
    label: "Act",
    icon: MousePointerClick,
    accent: "bg-amber-500 text-black",
    fields: [
      {
        key: "instruction",
        label: "Instruction",
        multiline: true,
        required: true,
        placeholder:
          "e.g. click the sign in button, type 'hello' into the search input",
      },
    ],
    outputs: [
      { path: "worked", label: "Worked" },
      { path: "message", label: "Message" },
      { path: "url", label: "URL" },
    ],
  },
  extract: {
    type: "extract",
    kind: "action",
    label: "Extract",
    icon: Globe,
    accent: "bg-purple-500 text-white",
    fields: [
      {
        key: "instruction",
        label: "Instruction",
        multiline: true,
        required: true,
        placeholder:
          "e.g. extract all product prices, extract the page title",
      },
    ],
    outputs: [
      { path: "extracted", label: "Extracted" },
      { path: "raw", label: "Raw" },
    ],
  },
  observe: {
    type: "observe",
    kind: "action",
    label: "Observe",
    icon: MousePointerClick,
    accent: "bg-indigo-500 text-white",
    fields: [
      {
        key: "instruction",
        label: "Instruction",
        multiline: true,
        required: true,
        placeholder:
          "e.g. find all clickable buttons, find input fields for name and email",
      },
    ],
    outputs: [
      { path: "actions", label: "Actions" },
    ],
  },
  agent: {
    type: "agent",
    kind: "action",
    label: "Agent",
    icon: MousePointerClick,
    accent: "bg-rose-500 text-white",
    fields: [
      {
        key: "instruction",
        label: "Instruction",
        multiline: true,
        required: true,
        placeholder:
          "e.g. search for NVDA stock price, find the best running shoes",
      },
    ],
    outputs: [
      { path: "succeeded", label: "Succeeded" },
      { path: "message", label: "Message" },
      { path: "completed", label: "Completed" },
    ],
  },
} satisfies Record<string, NodeDefinition>

export type NodeType = keyof typeof nodeRegistry

// Plain JSON only (synced through Liveblocks later). type keys into the registry;
// kind and title are denormalized so the server can read them without the registry.
export type StepNodeData = {
  type: NodeType
  kind: StepNodeKind
  title: string
  values: Record<string, string>
}

export type StepNodeType = Node<StepNodeData, "step">

export type ActionNodeType = {
  [K in NodeType]: (typeof nodeRegistry)[K]["kind"] extends "action" ? K : never
}[NodeType]
