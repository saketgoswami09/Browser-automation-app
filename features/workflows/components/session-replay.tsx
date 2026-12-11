"use client"

import Hls from "hls.js"
import { useEffect, useRef, useState } from "react"

type ReplayState = "loading" | "ready" | "error"

export function SessionReplay({ sessionId }: { sessionId: string }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<ReplayState>("loading")
  const [error, setError] = useState<string>()

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const playlistUrl = `/api/replays/${encodeURIComponent(sessionId)}`
    let isDisposed = false
    let pollTimeout: ReturnType<typeof setTimeout> | undefined
    let hls: Hls | undefined

    // Keep checking until Browserbase finishes preparing the recording.
    const pollForPlaylist = async () => {
      try {
        const response = await fetch(playlistUrl, { cache: "no-store" })

        if (isDisposed) return

        if (response.status === 425) {
          pollTimeout = setTimeout(pollForPlaylist, 2000)
          return
        }

        if (!response.ok) {
          setError(`Could not load this recording (${response.status}).`)
          setState("error")
          return
        }

        setState("ready")

        // hls.js handles browsers without native HLS; Safari can play it directly.
        if (Hls.isSupported()) {
          hls = new Hls()
          hls.on(Hls.Events.ERROR, (_event, data) => {
            if (data.fatal && !isDisposed) {
              setError("Playback failed while loading the recording.")
              setState("error")
            }
          })
          hls.loadSource(playlistUrl)
          hls.attachMedia(video)
          return
        }

        if (video.canPlayType("application/vnd.apple.mpegurl")) {
          video.src = playlistUrl
          return
        }

        setError("This browser does not support HLS playback.")
        setState("error")
      } catch {
        if (isDisposed) return
        setError("Could not connect to the replay service.")
        setState("error")
      }
    }

    void pollForPlaylist()

    return () => {
      // Stop polling and release the player when the session ID changes or unmounts.
      isDisposed = true
      if (pollTimeout) clearTimeout(pollTimeout)
      hls?.destroy()
      video.removeAttribute("src")
      video.load()
    }
  }, [sessionId])

  return (
    <div className="space-y-2">
      <video
        ref={videoRef}
        className="aspect-video w-full rounded-md bg-black"
        controls
        playsInline
      />
      {state === "loading" && (
        <p className="text-sm text-muted-foreground">Waiting for the recording…</p>
      )}
      {state === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
