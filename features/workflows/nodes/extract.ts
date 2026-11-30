import type { Stagehand } from "@browserbasehq/stagehand"

export async function extractNode({
  stagehand,
  instruction,
}: {
  stagehand: Stagehand
  instruction: string
}) {
  if (!stagehand) {
    throw new Error("extract node received no Stagehand instance")
  }

  const page = stagehand.context.pages()[0]

  if (!page) {
    throw new Error("Stagehand has no open page")
  }

  const result = await stagehand.extract(instruction)

  return {
    extracted: result.extraction || "",
    raw: result.extraction,
  }
}