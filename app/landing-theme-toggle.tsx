"use client"

import { Moon, Sun } from "lucide-react"

import { useThemeState } from "@/components/theme-provider"

import styles from "./landing.module.css"

export function LandingThemeToggle() {
  const { isDark, toggleTheme } = useThemeState()

  return (
    <button
      className={styles.themeToggle}
      type="button"
      aria-label="Dark theme"
      aria-pressed={isDark}
      aria-keyshortcuts="D"
      title="Toggle theme (D)"
      onClick={toggleTheme}
    >
      <Sun className={styles.themeSun} aria-hidden="true" size={19} />
      <Moon className={styles.themeMoon} aria-hidden="true" size={19} />
    </button>
  )
}
