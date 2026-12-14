"use client"

import { UserButton } from "@clerk/nextjs"
import { Workflow } from "lucide-react"

export function LandingUserButton() {
  return (
    <UserButton
      appearance={{
        elements: {
          rootBox: "flex size-full items-center justify-center",
          avatarBox: "size-(--landing-account-size)",
          userButtonTrigger: "size-(--landing-account-size)",
        },
      }}
    >
      <UserButton.MenuItems>
        <UserButton.Link
          label="Open workspace"
          href="/workflows"
          labelIcon={<Workflow size={16} aria-hidden="true" />}
        />
      </UserButton.MenuItems>
    </UserButton>
  )
}
