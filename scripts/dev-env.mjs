import { existsSync, readFileSync } from "node:fs"
import { parse } from "dotenv"

const localEnv = ".env.local"

// Let Next.js load the local database URL instead of a stale shell value.
if (existsSync(localEnv) && parse(readFileSync(localEnv)).DATABASE_URL) {
  delete process.env.DATABASE_URL
}
