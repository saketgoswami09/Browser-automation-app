import Browserbase, { APIError } from "@browserbasehq/sdk"
import { auth } from "@clerk/nextjs/server"

export const runtime = "nodejs"

// Proxy the HLS playlist so Browserbase's secret API key stays on the server.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { userId, orgId, has } = await auth()
  if (!userId) return new Response("Unauthorized", { status: 401 })
  if (!orgId) return new Response("An active organization is required", { status: 403 })
  if (!has({ plan: "org:pro" })) {
    return new Response("The Pro plan is required to view replays", { status: 403 })
  }

  const { sessionId } = await params
  const apiKey = process.env.BROWSERBASE_API_KEY
  if (!apiKey) {
    console.error("BROWSERBASE_API_KEY is not configured")
    return new Response("Replay service is unavailable", { status: 503 })
  }

  const browserbase = new Browserbase({ apiKey })

  try {
    // Session metadata binds each recording to the org that started its workflow.
    const session = await browserbase.sessions.retrieve(sessionId)
    if (session.userMetadata?.relayaOrgId !== orgId) {
      return new Response("Not Found", { status: 404 })
    }

    // Replay metadata identifies the first recorded tab and its playlist.
    const replay = await browserbase.sessions.replays.retrieve(sessionId)
    const page = replay.pages[0]
    if (!page) {
      return new Response(null, {
        status: 425,
        headers: { "Retry-After": "2", "Cache-Control": "no-store" },
      })
    }

    const playlist = await browserbase.sessions.replays.retrievePage(
      sessionId,
      page.pageId
    )

    return new Response(await playlist.text(), {
      headers: {
        "Content-Type": "application/vnd.apple.mpegurl",
        "Cache-Control": "no-store",
      },
    })
  } catch (error) {
    if (error instanceof APIError && error.status) {
      return new Response(null, {
        status: error.status,
        headers: {
          "Cache-Control": "no-store",
          ...(error.status === 425 ? { "Retry-After": "2" } : {}),
        },
      })
    }

    console.error("Failed to retrieve Browserbase replay", error)
    return new Response("Replay service is unavailable", { status: 502 })
  }
}
