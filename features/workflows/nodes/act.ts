import type { Stagehand } from "@browserbasehq/stagehand"

export async function actNode({
  stagehand,
  instruction,
}: {
  stagehand: Stagehand
  instruction: string
}) {
  if (!stagehand) {
    throw new Error("act node received no Stagehand instance")
  }

  const page = stagehand.context.pages()[0]

  if (!page) {
    throw new Error("Stagehand has no open page")
  }

  const result = await stagehand.act(instruction)

  return {
    worked: result.success,
    message: result.message || "Action completed",
    url: page.url(),
  }
}