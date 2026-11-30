import type { Stagehand } from "@browserbasehq/stagehand"

export async function observeNode({
  stagehand,
  instruction,
}: {
  stagehand: Stagehand
  instruction: string
}) {
  if (!stagehand) {
    throw new Error("observe node received no Stagehand instance")
  }

  const page = stagehand.context.pages()[0]

  if (!page) {
    throw new Error("Stagehand has no open page")
  }

  const actions = await stagehand.observe(instruction)

  return {
    actions: actions.map((action) => ({
      description: action.description,
      selector: action.selector,
    })),
  }
}