import type { Stagehand } from "@browserbasehq/stagehand"

export async function openUrl({
  stagehand,
  url,
}: {
  stagehand: Stagehand
  url: string
}) {
  if (!stagehand) {
    throw new Error("openUrl received no Stagehand instance")
  }

  const page = stagehand.context.pages()[0]

  if (!page) {
    throw new Error("Stagehand has no open page")
  }

  await page.goto(url, {
    waitUntil: "load",
    timeoutMs: 30_000,
  })

  return {
    url: page.url(),
    title: await page.title(),
  }
}