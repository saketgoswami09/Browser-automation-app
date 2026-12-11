import type { Stagehand } from "@browserbasehq/stagehand"

import type {
  ActionNodeType,
  NodeType,
} from "@/features/workflows/nodes/node-registry"

import { openUrl } from "./open-url"
import { actNode } from "./act"
import { extractNode } from "./extract"
import { observeNode } from "./observe"
import { agentNode } from "./agent"
import { sendEmail } from "./send-email"

export type NodeContext = {
  values: Record<string, string>
  getStagehand: () => Promise<Stagehand>
}

export type NodeExecutor = (ctx: NodeContext) => Promise<unknown>

export const nodeExecutors: Partial<Record<NodeType, NodeExecutor>> = {
  "open-url": async ({ values, getStagehand }) => {
    if (!values.url) {
      throw new Error("open-url node requires a URL")
    }

    return openUrl({
      stagehand: await getStagehand(),
      url: values.url,
    })
  },
  "send-email": async ({ values }) => {
    if (!values.to) {
      throw new Error("send-email node requires a recipient")
    }
    if (!values.subject) {
      throw new Error("send-email node requires a subject")
    }
    if (!values.body) {
      throw new Error("send-email node requires a body")
    }

    return sendEmail({
      to: values.to,
      subject: values.subject,
      body: values.body,
    })
  },
  act: async ({ values, getStagehand }) => {
    if (!values.instruction) {
      throw new Error("act node requires an instruction")
    }

    return actNode({
      stagehand: await getStagehand(),
      instruction: values.instruction,
    })
  },
  extract: async ({ values, getStagehand }) => {
    if (!values.instruction) {
      throw new Error("extract node requires an instruction")
    }

    return extractNode({
      stagehand: await getStagehand(),
      instruction: values.instruction,
    })
  },
  observe: async ({ values, getStagehand }) => {
    if (!values.instruction) {
      throw new Error("observe node requires an instruction")
    }

    return observeNode({
      stagehand: await getStagehand(),
      instruction: values.instruction,
    })
  },
  agent: async ({ values, getStagehand }) => {
    if (!values.instruction) {
      throw new Error("agent node requires an instruction")
    }

    return agentNode({
      stagehand: await getStagehand(),
      instruction: values.instruction,
    })
  },
} satisfies Record<ActionNodeType, NodeExecutor>
