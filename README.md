# Relaya

**A collaborative visual workflow builder for AI browser automation.**

![Next.js](https://img.shields.io/badge/Next.js-16.4.6-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19.3.1-149ECA?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)
![Trigger.dev](https://img.shields.io/badge/Trigger.dev-4.9.6-16A34A)
![Stagehand](https://img.shields.io/badge/Stagehand-3.7.4-7C3AED)

## Project Overview

Relaya lets teams assemble browser tasks as connected nodes, configure them with natural language, and execute them in a remote browser. It combines a shared React Flow canvas with Stagehand automation, Browserbase sessions, and Trigger.dev background execution.

The project targets developers and operations teams working with repetitive browser interactions or information extraction on websites. Its value is the combination of collaborative authoring and dependency-aware execution: one step navigates a page, another extracts information, and later steps consume earlier outputs without a separate automation script.

**Engineering highlights:**

- A typed node registry drives rendering, configuration fields, output references, and executor coverage.
- A graph runner orders dependencies and interpolates upstream results into downstream inputs.
- Liveblocks synchronizes graph edits, cursors, and collaborator avatars.
- Clerk organization identity scopes database operations and collaboration rooms.
- A reusable browser session and live task metadata connect automation execution to canvas feedback.

**Current status:** the editor, collaborative authoring, workflow execution, run history, step output inspection, and Browserbase replay path are implemented. Free users have five workflow runs per Clerk user; Agent nodes and replay playback require the organization Pro plan. The root dashboard provides an empty-workspace screen. Detailed worker logs and cancellation controls are not implemented. Limitations below describe current code; future improvements are proposals.

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Core Engineering Workflows](#core-engineering-workflows)
- [Technical Deep Dive](#technical-deep-dive)
- [Database Design](#database-design)
- [API Documentation](#api-documentation)
- [Security and Performance](#security-and-performance)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Engineering Challenges and Trade-offs](#engineering-challenges-and-trade-offs)
- [Future Improvements](#future-improvements)
- [Screenshots and Demo](#screenshots-and-demo)

## Key Features

| Feature | Technical implementation | Current scope |
| --- | --- | --- |
| Visual workflow editor | React Flow custom nodes, registry-generated palette, inspector fields, connections, selection, deletion, and zoom controls. | Implemented; new graphs begin with a Start node. |
| Collaborative authoring | `useLiveblocksFlow` synchronizes nodes and edges; `Cursors` and `AvatarStack` expose presence. A workflow UUID doubles as its room ID. | Implemented through Liveblocks. |
| AI browser operations | Stagehand executes navigation, actions, extraction, observation, and agent instructions inside Browserbase. | Open URL, Act, Extract, Observe, and Agent; Agent requires Pro. Gemini 2.5 Flash is configured. |
| Email delivery | A Send Email node sends plain-text email through Resend. | Implemented; requires `RESEND_API_KEY` and uses Resend's onboarding sender. |
| Outputs between steps | An upstream traversal exposes insertable `{{ nodeId.path }}` tokens; the worker resolves them against earlier results. | String substitution supports nested object and array paths. |
| Background runs and feedback | A Server Action saves the graph and triggers a tagged task; a shared realtime subscription feeds node indicators and run history. | Five free runs per Clerk user; step output/error details are shown, but detailed worker logs are not. |
| Organization workspaces | Clerk prebuilt auth, organization selection/switching/profile components, organization-filtered SQL, and private room groups. | Organization-level access; no custom workflow roles. |
| Workflow lifecycle | Server Actions create generated-name workflows, list organization workflows, and delete rows and rooms. | Create/list/delete implemented; rename and version history absent. |
| Browser session replay | Browserbase recordings are exposed through an authenticated server proxy and played in the console. | Completed-run replay is available to Pro organizations; session ownership is checked against the active organization. |
| Adjustable workspace | Resizable canvas/log/inspector panes, collapsible sidebar, themes, and a `D` theme shortcut outside typing fields. | Primarily a desktop workspace. |

### Available nodes

Definitions live in [node-registry.ts](features/workflows/nodes/node-registry.ts); dispatch and input checks live in [node-executors.ts](features/workflows/nodes/node-executors.ts).

| Node | Input | Behavior | Declared outputs |
| --- | --- | --- | --- |
| Start | None | Visual entry marker with no executor. | None |
| Open URL | `url` | Navigates the first page, waits for `load`, and applies a 30-second navigation timeout. | `url`, `title` |
| Act | `instruction` | Calls `stagehand.act()` and wraps its outcome. | `worked`, `message`, `url` |
| Extract | `instruction` | Calls `stagehand.extract()` without a custom schema and wraps its `extraction` property. | `extracted`, `raw` |
| Observe | `instruction` | Calls `stagehand.observe()` and maps candidates to descriptions and selectors. | `actions` |
| Agent | `instruction` | Creates a Stagehand agent using Gemini for planning and execution, then executes the instruction. | `succeeded`, `message`, `completed` |
| Send Email | `to`, `subject`, `body` | Sends a plain-text message through Resend using `onboarding@resend.dev`. | `id` |

Observe returns candidate data; Act currently accepts a fresh instruction rather than directly consuming an observed action object. Extract has no user-defined structured schema. Agent asserts its result type without runtime validation. Send Email requires a configured Resend API key and uses the provider's onboarding sender address.

## Technology Stack

Versions reflect `package.json`; `package-lock.json` records the resolved dependency tree.

| Category | Technology | Purpose | Use in this project |
| --- | --- | --- | --- |
| Application | Next.js 16.4.6 | Web UI and backend | App Router, Server Components, Server Actions, Route Handlers, route boundaries, and Clerk integration in `proxy.ts`. |
| UI runtime | React 19.3.1 / TypeScript 5 | Components and static contracts | Providers, transitions, memoized nodes, registry-derived action types, and schema-derived database rows; strict mode enabled. |
| Graph editor | React Flow 12.12.x | Visual graph editing | Custom nodes, connections, viewport positioning, inspector state, and incoming-edge discovery. |
| Collaboration | Liveblocks 3.25.x | Shared graph and presence | React Flow adapter, cursors, avatars, organization-bound rooms, and ID-token authentication. |
| Identity | Clerk Next.js 7.10.x / Clerk UI | Authentication and organizations | Prebuilt auth screens, organization switching, server identity, and profile resolution. |
| Database | Neon serverless driver / Drizzle ORM 0.45.x | PostgreSQL persistence | HTTP database access, organization-filtered queries, and JSONB execution snapshots. |
| Schema tooling | Drizzle Kit 0.31.x | Database changes | Push, migration generation, and migration application scripts. |
| Background jobs | Trigger.dev 4.9.6 | Execution and live status | Tagged tasks, retries, metadata, scoped frontend read tokens, and shared React subscription. |
| Automation | Stagehand 3.7.x / Browserbase | Remote browser control | One lazy session per task attempt and natural-language operations on its first page. |
| AI | Google Gemini 2.5 Flash | Browser reasoning | Explicit model configuration in the task and Agent executor through the Browserbase-hosted path. |
| Algorithms | `toposort` 2.0.x | Graph ordering | Cycle detection and dependency ordering. |
| Presentation | Tailwind CSS 4, shadcn/ui, Radix UI, Lucide, `next-themes` | Styling and interaction | UI primitives, theme variables, icons, tooltips, toasts, and navigation. |
| Email | Resend 6.43.x | Workflow email delivery | Send Email node; plain-text messages. |
| Utilities | `react-resizable-panels` 4.24.x / `unique-names-generator` | Layout and naming | Adjustable panes and adjective-animal workflow names. |
| Development | ESLint 9 / Prettier 3 / npm | Quality tooling | Next.js lint presets, Tailwind-aware formatting, type checking, and lockfile installation. |

The shared UI library also includes chart, message, attachment, trace, and code-block primitives. Recharts and Shiki support those components; they do not constitute an implemented analytics dashboard, chat feature, or execution-log viewer.

## System Architecture

Relaya is a Next.js application with a separately executed background task. Feature code is grouped under `features/workflows/`. Server Actions, Route Handlers, database functions, and the Trigger.dev task form the backend.

```mermaid
flowchart LR
    subgraph Web[Next.js application]
        UI[React Flow editor and inspector]
        Server[Server Components and Server Actions]
        Routes[Liveblocks Route Handlers]
    end
    Clerk[Clerk identity and organizations]
    DB[(Neon PostgreSQL)]
    LB[Liveblocks rooms and presence]
    Trigger[Trigger.dev runs and metadata]
    subgraph Worker[Trigger.dev worker]
        Runner[Graph runner]
        Executors[Node executors and Stagehand]
    end
    Browser[Browserbase session and model gateway]
    Model[Google Gemini 2.5 Flash]
    Sites[Target websites]

    UI -->|Session and organization UI| Clerk
    Server -->|Resolve identity| Clerk
    Routes -->|Identity and profiles| Clerk
    UI -->|Load and invoke actions| Server
    Server -->|Workflow queries and snapshot| DB
    UI -->|Identity token and avatars| Routes
    Routes -->|Identify user| LB
    Server -->|Room permissions| LB
    UI <-->|Graph edits and presence| LB
    Server -->|Trigger tagged run| Trigger
    Trigger -->|Execute task| Runner
    Runner -->|Read saved graph| DB
    Runner --> Executors
    Executors -->|Reuse session| Browser
    Browser -->|Model requests| Model
    Browser <-->|Navigate and interact| Sites
    Runner -->|Step metadata| Trigger
    Trigger -->|Scoped realtime updates| UI
```

### State ownership

| State | Owner | Persistence strategy |
| --- | --- | --- |
| Identity and active organization | Clerk | Server helpers and Clerk components resolve the session. |
| Collaborative draft | Liveblocks | Room storage synchronizes graph changes; React Flow provides the editor store. |
| Workflow record and execution graph | PostgreSQL | Run writes a snapshot; the editor does not hydrate from this database graph. |
| Run lifecycle | Trigger.dev | Tagged runs, `metadata.steps`, and final output provide execution status. |
| Intermediate outputs | Worker memory and Trigger.dev output | An output map supports interpolation within one attempt; step outputs are published to run metadata/output and are not stored in the workflow table. |
| Selection, viewport, focus, and tabs | React Flow / React | UI state drives the local inspector and controls. |

Collaborative edits are not automatically written to PostgreSQL. A task receives workflow and organization IDs, then reloads the saved graph. These boundaries matter for queued-run consistency and recovery.

## Core Engineering Workflows

### Create and open a workflow

1. Sign in with Clerk and select an organization through `/choose-organization` or the switcher.
2. New workflow generates an adjective-animal name and invokes `createWorkflowAction()`.
3. The action derives the organization from the session, inserts a row, revalidates the workflow layout path, and redirects to `/workflows/<uuid>`.
4. The detail page loads by both organization and workflow ID; inaccessible records produce not-found.
5. The page creates or updates a Liveblocks room with empty default access and write permission for the owning organization group. Its compatibility path recreates a room if the stored organization differs.
6. The server creates a one-hour public token restricted to reading runs tagged `workflow:<uuid>`.
7. Room, run-state, and React Flow providers mount the editor. A new room starts with one Start node.

The dashboard at `/workflows` shows an empty-workspace prompt with a create-workflow action; the sidebar provides organization workflow navigation.

### Configure data flow

1. Palette selections create UUID-identified nodes at the viewport center.
2. The inspector renders manifest fields and updates node data through React Flow.
3. The upstream hook follows incoming edges to discover all ancestors, including indirect dependencies.
4. Clicking an output chip appends a token to the last focused field, falling back to the first field.
5. During execution, each field is interpolated against earlier node results.

For example, an Extract instruction can include `Extract the heading from {{ <open-url-node-id>.url }}` after connecting it downstream of Open URL. The inspector inserts the real node UUID.

### Save, execute, and display progress

```mermaid
sequenceDiagram
    actor User
    participant Editor
    participant Action as Next.js Server Action
    participant DB as PostgreSQL
    participant Trigger as Trigger.dev
    participant Worker as Workflow task
    participant Browser as Stagehand and Browserbase

    User->>Editor: Click Run
    Editor->>Editor: Validate trigger count, edges, and cycles
    Editor->>Action: runWorkflowAction(id, graph)
    Action->>Action: Resolve user and organization; check plan and usage
    Action->>DB: Update matching workflow graph
    Action->>Trigger: Trigger IDs with workflow tag
    Trigger-->>Action: Run handle
    Action-->>Editor: Run handle
    Trigger->>Worker: Start task attempt
    Worker->>DB: Read workflow by organization and ID
    Worker->>Worker: Order connected nodes topologically
    loop Each executable node
        Worker->>Trigger: Flush running metadata
        Worker->>Worker: Interpolate fields
        Worker->>Browser: Initialize on demand and execute
        Browser-->>Worker: Node result
        Worker->>Worker: Store result in output map
        Worker->>Trigger: Flush done metadata
        Trigger-->>Editor: Realtime update
    end
    Worker->>Browser: Close session
    Worker-->>Trigger: Return final step list
    Trigger-->>Editor: Final output and status
```

An executor exception marks its node failed, flushes metadata, attempts browser cleanup, and rethrows for Trigger.dev retries. The console lists run steps, shows step output/error details, and offers a replay for completed runs. Browserbase's API key stays server-side; the replay endpoint checks the session's organization metadata before proxying the HLS playlist. Worker messages use Trigger.dev logging, but detailed worker logs are not shown in the UI.

### Delete a workflow

The delete action removes an organization-matching row, deletes its Liveblocks room, revalidates, and redirects to `/`. Database and room deletion are sequential operations without shared transactional recovery.

## Technical Deep Dive

### Registry-driven extension contract

The registry defines kind, label, icon, accent, fields, and output paths. The palette, inspector, canvas node, and output picker consume it. TypeScript derives `ActionNodeType` from entries whose kind is `action`; the executor map uses `satisfies Record<ActionNodeType, NodeExecutor>` to require an executor for each action.

Adding a node involves its implementation, executor registration, and manifest entry under `features/workflows/nodes/`. The runner and canvas require no new per-node branch. This static contract does not validate submitted JSON at runtime.

### Graph semantics

[validateGraph()](features/workflows/lib/vaildate-graph.ts) is a pure helper reused in the client and server. It requires one trigger, at least one edge, and an acyclic edge graph. Executors check required values when they run.

The runner topologically sorts nodes, filters out nodes touching no edge, and executes the remaining actions sequentially. Independent branches share one mutable page and are serialized. Current boundaries include:

- Connected components unreachable from Start can execute.
- Start has no executor, so its initialized metadata entry remains `pending` even in a successful run.
- Validation does not comprehensively check node shapes, IDs, edge endpoints, field types, or reference ancestry.
- Loaded JSONB is cast to `WorkflowGraph` rather than parsed against a runtime schema.

### Ancestor traversal and interpolation

[useUpstreamConnections()](features/workflows/hooks/use-upstream-connections.ts) uses breadth-first incoming-edge traversal with a visited set. It collects each ancestor once, presents nearer ancestors first, and memoizes the derived output picker data.

[interpolate()](features/workflows/lib/interpolate.ts) resolves tokens such as `{{ extract-node.raw.items[0].name }}` against the run's output map. Dotted and bracketed paths are supported. Missing/null values become empty strings, primitives become strings, and objects/arrays become JSON text. It performs no expression evaluation.

This supports flexible text inputs but can silently erase invalid references. The editor suggests upstream outputs; the interpolation helper does not enforce that restriction. Intermediate outputs remain in memory for the current attempt.

### Browser lifecycle and AI outcomes

The worker lazily creates Stagehand in `BROWSERBASE` mode with Gemini 2.5 Flash and reuses the same session. Every current executor targets its first page. Session reuse preserves navigation state and avoids per-node browser initialization.

`disablePino: true` avoids a logging-worker resolution issue in Trigger.dev's bundled output. The task closes Stagehand on normal completion and in its executor-error path, but has no top-level `finally` covering every initialization, metadata, or cancellation failure.

Act and Agent expose reported success flags. Returning `false` does not throw, so a node can be marked `done` despite an unsuccessful operation. Extract and Agent also lack runtime output schemas.

### Realtime metadata and retry behavior

The task publishes `RunStep[]` in `metadata.steps`. Explicitly flushing `running` before an executor prevents a fast `done` update from hiding the running state. Flushing `failed` before rethrowing preserves failure visibility when no normal task output exists.

[WorkflowRunsProvider](features/workflows/components/workflow-runs-provider.tsx) opens one tagged realtime subscription for the editor. It selects the newest run by creation time, prefers successful output over metadata, and treats only `QUEUED`/`EXECUTING` as live for indicators.

`trigger.config.ts` sets Node 24, a 3,600-compute-second maximum, and up to three attempts with randomized exponential backoff between one and ten seconds; retries are enabled in development. There are no custom queues, schedules, concurrency limits, idempotency keys, or per-node checkpoints. Retrying can repeat earlier browser side effects.

## Database Design

The application defines the `workflows` and `free_workflow_usage` tables in [schema.ts](features/workflows/lib/schema.ts). [lib/db/index.ts](lib/db/index.ts) creates Drizzle over Neon's HTTP driver and re-exports the schema.

| Column | Type | Constraints/default | Purpose |
| --- | --- | --- | --- |
| `id` | UUID | Primary key; random default | Workflow URL, room ID, and run-tag identity. |
| `org_id` | Text | Not null | External Clerk organization ID used for query scoping. |
| `name` | Text | Not null | Generated display name. |
| `graph` | JSONB | Nullable | Last graph saved through Run, including nodes, positions, data, and edges. |
| `created_at` | Timestamp | Not null; `now()` | Creation time and descending list order. |
| `updated_at` | Timestamp | Not null; `now()` | Explicitly updated on graph save; no database update trigger. |

The `free_workflow_usage` table stores a per-Clerk-user run counter (`user_id`, `run_count`, and `updated_at`). Free runs are limited to five per user across organizations; Pro organizations skip this quota. The counter increments before the Trigger.dev task is launched, so a failed trigger may still consume a free run.

`free_workflow_usage` has a `user_id` text primary key, `run_count` integer defaulting to zero, and `updated_at` timestamp. It is independent of organization membership.

`Workflow` derives from `typeof workflows.$inferSelect`. The JSONB column has no database-level graph constraints.

Clerk owns identity and membership; there are no local identity tables or external foreign keys. Liveblocks owns shared room storage and presence. Trigger.dev owns run records; no local run/step tables exist. JSONB keeps evolving graph structures together while sacrificing relational node constraints and convenient per-node querying.

The primary key is the only schema-declared index. There is no `org_id`, composite organization/creation-time, or JSONB index. Lists filter by organization and sort by creation time without pagination; detail reads, updates, and deletes combine organization and workflow ID.

Drizzle migrations live in `drizzle/`; `db:push` is also available for direct schema synchronization during fresh development setup. Review generated SQL before applying migration-based changes.

## API Documentation

### HTTP endpoints

| Method and path | Authentication | Request | Response / purpose |
| --- | --- | --- | --- |
| `POST /api/liveblocks/auth` | Clerk user and active organization | No application body required by handler. | Calls `identifyUser()` with user ID, organization/group IDs, and profile information; forwards Liveblocks body/status. Explicit `401` for missing identity and `500` on handled errors. |
| `POST /api/liveblocks/users` | Clerk user and active organization | `{ "userIds": ["user_example"] }` | Ordered array of `{ "name": "...", "avatar": "..." }` entries or `null`; empty list returns `[]`. Invalid array shape returns `400`; handled server errors return `500`. |
| `GET /api/replays/<sessionId>` | Clerk user, active organization, and Pro plan | Browserbase session ID in path. | Proxies the session's HLS playlist after verifying the session belongs to the active organization; returns `425` while the recording is being prepared. |
| `GET /pricing` | Clerk user with an active organization | None. | Displays Clerk's organization pricing table; Agent and replay access use the `org:pro` plan feature. |

Clerk middleware can handle unauthenticated requests before these handler responses. User resolution filters invalid strings, deduplicates lookups, queries Clerk in parallel batches of up to 100, and reconstructs original order. It does not filter users by organization membership or cap total input length.

### Server Actions

Workflow mutations use [actions.ts](features/workflows/actions.ts) through Next.js Server Action transport, rather than stable REST endpoints. Each requires an active organization.

| Action | Input | Effect / result | Authorization detail |
| --- | --- | --- | --- |
| `createWorkflowAction` | `name` | Insert, revalidate, redirect to detail. | Organization derived from session. |
| `deleteWorkflowAction` | Workflow `id` | Delete row and room; redirect to `/`. | Requires a matching organization row; missing rows throw. |
| `runWorkflowAction` | `{ id, graph }` | Validate, save, apply plan/quota rules, trigger, return run handle. | Agent nodes require Pro. Free runs are capped at five per Clerk user. Save is organization-filtered; worker reads by organization and ID. The save does not verify a row matched before triggering. |
| `cancelWorkflowRunAction` | `runId` | Calls `runs.cancel()`. | Checks active organization but does not verify run ownership; no UI invokes it. |

The detail page also mints a read-only token for the workflow run tag, expiring after one hour. No automatic refresh flow is implemented.

## Security and Performance

### Implemented security

- Clerk route protection covers matched pages and API routes; sign-in/sign-up are public.
- Workflow queries use server-derived organization identity; the worker reads with organization and workflow IDs.
- Room creation uses empty default access and organization-group write permission; ID tokens carry matching group identity.
- Clients receive scoped run-read tokens instead of the Trigger.dev server secret.
- Server and worker credentials use environment variables; `.env*` files are Git-ignored.
- Shared graph checks, executor input checks, API request checks, handled server errors, and route loading/not-found/error boundaries provide basic validation and recovery UI.

Known gaps include cancellation ownership, unrestricted organization-member resolution, and incomplete runtime graph validation. Free usage is counted per Clerk user, while Pro status is organization-scoped. There is no application-defined database row-level security, general rate limiter, browser URL policy, or custom role enforcement. Graph instructions and browser data pass through the configured external automation services.

### Implemented performance choices

| Choice | Effect and boundary |
| --- | --- |
| Lazy, reused browser | Avoids initialization for unused sessions and preserves state across steps; execution remains serial. |
| Shared run subscription | Nodes consume provider context instead of opening individual realtime subscriptions. |
| Memoized nodes and derived data | `memo`, `useMemo`, and store selectors reduce avoidable work; ancestor discovery still updates with graph arrays. |
| Batched user resolution | Deduplication and parallel batches avoid per-avatar requests; total request size is unbounded. |
| Liveblocks `throttle={16}` | Configures frequent shared updates; no measured latency claim is established. |
| Explicit progress flushes | Preserves short-lived state visibility at the cost of metadata publication around steps. |
| Server database reads | Server Components access Drizzle directly without a separate client query-cache layer. |

Create/delete actions call `revalidatePath("/workflows", "layout")`. There is no explicit Redis, React Query, or cached database-query layer. No benchmarks or load-test results are committed.

## Project Structure

```text
relaya/
├── app/
│   ├── (auth)/                       # Sign-in, sign-up, organization selection
│   ├── (dashboard)/
│   │   ├── layout.tsx                # Sidebar and workspace frame
│   │   ├── page.tsx                  # Empty-workspace dashboard
│   │   └── workflows/[id]/           # Editor page, loading/error/not-found UI
│   ├── api/liveblocks/{auth,users}/  # Identity and profile endpoints
│   ├── organization-profile/         # Clerk organization management
│   ├── layout.tsx                    # Global providers
│   └── globals.css                   # Tailwind and themes
├── features/workflows/
│   ├── actions.ts                    # Create, delete, run, cancel actions
│   ├── data.ts                       # Organization-filtered persistence
│   ├── components/
│   │   ├── canvas.tsx                # Collaborative graph
│   │   ├── right-sidebar.tsx         # Palette, inspector, run/delete controls
│   │   ├── step-node.tsx             # Node display and run indicators
│   │   ├── room.tsx                  # Collaboration providers
│   │   ├── workflow-runs-provider.tsx # Shared realtime subscription
│   │   ├── workflow-shell.tsx        # Resizable layout
│   │   ├── workflow-nav.tsx          # Listing and creation UI
│   │   └── logs.tsx                  # Run steps and replay selection
│   ├── hooks/use-upstream-connections.ts # Ancestor output discovery
│   ├── lib/
│   │   ├── schema.ts                 # Drizzle schema and workflow types
│   │   ├── vaildate-graph.ts          # Shared checks; existing filename spelling
│   │   ├── interpolate.ts            # Output token replacement
│   │   └── generate-slug.ts          # Default names
│   ├── nodes/                        # Registry, dispatch, five implementations
│   └── tasks/run-workflow.ts         # Background runner
├── components/                       # Sidebar, theme, reusable UI library
├── hooks/                            # Shared UI hooks
├── lib/                              # Database, Liveblocks, highlighting utilities
├── design/                           # Design references
├── specs/                            # Development specifications
├── templates/                        # Reference step component
├── trigger/example.ts                # Sample outside configured task directory
├── .agents/skills/                   # Development-agent instructions
├── proxy.ts                          # Clerk protection
├── drizzle.config.ts                 # Schema and migration configuration
├── liveblocks.config.ts              # User metadata types
├── neon.ts                           # Branch policy; Neon Auth disabled
├── trigger.config.ts                 # Task discovery, runtime, retries, duration
└── package.json                      # Scripts and dependency declarations
```

Task discovery uses `dirs: ["features"]`; `trigger/example.ts` is outside that configuration. `neon.ts` assigns a seven-day TTL to newly created non-default branches; the application itself connects through `DATABASE_URL` and does not manage branches.

## Getting Started

### Prerequisites

- Node.js 24 and npm, matching the configured worker runtime. Next.js requires Node 20.9+; Stagehand supports `^20.19.0 || >=22.12.0`.
- A Neon PostgreSQL database reachable by the HTTP driver.
- Clerk with Organizations enabled and an organization for your user.
- Liveblocks project and server secret.
- Trigger.dev project and Development environment secret key.
- Browserbase access, API key, and access to the configured hosted model.

Local development still uses hosted services. No local service emulators or Docker Compose configuration are included.

### Installation

```bash
git clone <your-repository-url>
cd relaya
npm ci
```

Use your clone's actual directory name if different. `npm ci` installs the committed lockfile.

### Environment variables

Create `.env.local` in the root; no `.env.example` is committed. Replace all credential placeholders with your own service values:

```dotenv
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_REPLACE_ME
CLERK_SECRET_KEY=sk_test_REPLACE_ME
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/choose-organization
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL=/choose-organization

DATABASE_URL=postgresql://USER:PASSWORD@YOUR_NEON_HOST/DATABASE?sslmode=require
LIVEBLOCKS_SECRET_KEY=sk_REPLACE_ME
TRIGGER_SECRET_KEY=tr_dev_REPLACE_ME
BROWSERBASE_API_KEY=REPLACE_ME
RESEND_API_KEY=re_REPLACE_ME
```

| Configuration | Consumer / requirement |
| --- | --- |
| Clerk public key and routing variables | Next.js/Clerk SDK; fallback redirects above lead to organization selection. |
| `CLERK_SECRET_KEY` | Next.js server identity and profile lookup. |
| `DATABASE_URL` | Next.js, workflow worker, and Drizzle CLI. Drizzle explicitly loads `.env.local`. |
| `LIVEBLOCKS_SECRET_KEY` | Next.js room administration and identity; the module throws immediately if missing. |
| `TRIGGER_SECRET_KEY` | Next.js task triggers, read-token creation, and cancellation. Match the worker environment. |
| `BROWSERBASE_API_KEY` | Worker; explicitly passed to Stagehand. No separate provider key is configured by application code. |
| `RESEND_API_KEY` | Worker email node; required only for workflows containing Send Email. |

The client uses a Liveblocks auth endpoint, so `NEXT_PUBLIC_LIVEBLOCKS_PUBLIC_KEY` is unnecessary for this flow. Application code does not read `NEON_BRANCH_ID` or `NEON_FUNCTION_HOST_SUFFIX`. Stagehand can optionally read `BROWSERBASE_PROJECT_ID` to select a Browserbase project.

Set `project` in `trigger.config.ts` to your own Trigger.dev project reference; the committed reference belongs to the original setup. Keep CLI/SDK/hooks/build versions aligned at `4.9.6`.

### Database setup

For a fresh development database:

```bash
npm run db:push
```

For migration-based changes, generate and review SQL before applying it:

```bash
npm run db:generate
npm run db:migrate
```

Generated migrations go to `drizzle/`. No seed script or automatic startup migrations are present; workflow creation happens through the application action.

### Run locally

Start the web application in one terminal:

```bash
npm run dev
```

Authenticate and start the task worker in another:

```bash
npx trigger.dev@4.9.6 login
npx trigger.dev@4.9.6 dev --env-file .env.local
```

The [`dev` command](https://trigger.dev/docs/cli-dev-commands) runs tasks locally; `--env-file` supplies local task variables. Starting Next.js alone does not start a worker.

Visit `http://localhost:3000/sign-in`, then `/choose-organization`. Editor URLs are `/workflows/<uuid>`. A basic graph is **Start → Open URL → Extract**: configure the URL/instruction, connect the nodes, and click Run. Canvas indicators show progress; Trigger.dev provides worker logs.

**First-run note:** `/` is the public landing page. The dashboard at `/workflows` has a create action and a sidebar for selecting workflows.

### Production build and deployment

```bash
npm run build
npm run start
```

Configure production Clerk, database, Liveblocks, and Trigger.dev variables on the web host. Public Clerk variables must be available at build time. Server Actions, authentication, and Route Handlers require a Next.js server runtime; static export is not configured.

Set production `DATABASE_URL` and `BROWSERBASE_API_KEY` in Trigger.dev, then deploy the worker separately:

```bash
npx trigger.dev@4.9.6 deploy --env prod
```

The [`deploy` command](https://trigger.dev/docs/cli-deploy-commands) registers the worker independently of the web build. A deployment env file hydrates the CLI process, not deployed task secrets; configure those in the worker environment. The web server's production Trigger.dev key must target the same project/environment.

No Dockerfile, CI deployment workflow, hosting manifest, or verified deployment URL is committed. `.dockerignore` alone is not container deployment configuration.

### Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Next.js development server. |
| `npm run build` / `npm run start` | Production build / server. |
| `npm run lint` | ESLint with Next.js presets. |
| `npm run typecheck` | TypeScript without code emission. |
| `npm run format` | Prettier over TypeScript and TSX files. |
| `npm run db:push` | Apply schema directly. |
| `npm run db:generate` / `npm run db:migrate` | Generate / apply migrations. |

No application test suite or `test` script is present. Commands were checked against scripts, configuration, installed documentation, and the linked CLI references; this documentation change does not establish a successful live-service smoke test or build.

## Engineering Challenges and Trade-offs

These concerns are visible in the implementation, rather than claims about development history.

| Concern | Existing approach | Remaining trade-off |
| --- | --- | --- |
| Keeping editor and runner aligned | Shared manifest and compile-time executor coverage. | No runtime graph contract. |
| Coordinating drafts and execution | Liveblocks draft plus database snapshot on Run. | Worker reloads a mutable row; another save can change a queued run's graph. |
| Browser continuity | One session and sequential actions. | Branches share page state and cannot run independently in parallel. |
| Short/failed step visibility | Flush metadata before execution and failure propagation. | Extra publications; Start remains pending and only the latest run drives indicators. |
| Browser-task reliability | Whole-task retries with exponential backoff. | No checkpoints or idempotency; side effects can repeat. |
| Cross-service tenant boundaries | Clerk organization filters, room groups, scoped run tokens. | Cancellation and user resolution have weaker ownership checks; all organization members receive room write access. |
| Cross-service deletion | Database deletion followed by room deletion. | Failure can leave an orphaned room without recovery. |
| AI result interpretation | Small executor output wrappers. | Reported failure can still mean `done`; result schemas are not validated. |

The engineering depth lies in coordinating graph dependencies, collaborative state, remote browser state, retries, and realtime feedback across service boundaries.

## Future Improvements

These are **proposed improvements**, not implemented features or a committed roadmap.

- [ ] Complete first-run onboarding and provide a workflow index page at `/workflows` (the sidebar is the current workflow navigation).
- [ ] Verify cancellation ownership, restrict profile lookup to organization members, and reject unmatched workflow updates before triggering.
- [ ] Add runtime node/graph schemas, endpoint and Start-reachability checks, reference validation, and URL/protocol policy.
- [ ] Execute immutable graph revisions and associate each run with its revision.
- [ ] Add idempotency, explicit concurrency policy, appropriate step recovery, and guaranteed cleanup across failure/cancellation paths.
- [ ] Implement detailed worker logs, authorized Stop controls, launch/subscription error UI, and token refresh.
- [ ] Define executor success contracts, structured extraction schemas, and consistent Start-node progress.
- [ ] Add organization/time indexing, pagination, and cross-service deletion recovery.
- [ ] Test graph ordering, interpolation, tenant boundaries, failure behavior, and draft/run consistency; automate checks in CI.
- [ ] Improve small-screen layout; sidebar mobile mode is currently hardcoded off.

## Screenshots and Demo

| Asset | Availability |
| --- | --- |
| Current application screenshots | **TODO:** capture the implemented editor, collaboration, and execution states. |
| Demo video | **TODO:** add a video showing authoring, output references, and a browser run. |
| Live deployment | **TODO:** add a verified URL after configuring web and worker environments. |
| Existing design references | [Canvas](design/canvas.png), [node editor](design/node-editor-1.png), [running node](design/node-in-progress.png), [log/output layout](design/logs-with-output-panel.png). |

<details>
<summary>Canvas design reference</summary>

![Canvas design reference showing the intended collaborative workspace](design/canvas.png)

This is a design reference, not evidence of current runtime behavior. The Send Email node is now implemented. Other designs show detailed logs and output inspection that remain incomplete.

</details>
