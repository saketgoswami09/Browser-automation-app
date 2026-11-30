import type { Stagehand } from "@browserbasehq/stagehand"

export async function agentNode({
  stagehand,
  instruction,
}: {
  stagehand: Stagehand
  instruction: string
}) {
  if (!stagehand) {
    throw new Error("agent node received no Stagehand instance")
  }

  const page = stagehand.context.pages()[0]

  if (!page) {
    throw new Error("Stagehand has no open page")
  }

  // Create the agent instance first, then execute
  const agent = stagehand.agent({
    model: "google/gemini-2.5-flash",
    executionModel: "google/gemini-2.5-flash",
  })

  // Type assertion since AgentResult type may vary
  const result = await agent.execute(instruction) as {
    success: boolean
    message: string
    exitCode?: number
  }

  return {
    succeeded: result.success,
    message: result.message || "Agent task completed",
    completed: result.success ? true : false,
  }
}