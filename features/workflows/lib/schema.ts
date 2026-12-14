import { Edge } from "@xyflow/react"

import { integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core"
import { StepNodeType } from "@/features/workflows/nodes/node-registry"

export type WorkflowGraph = { nodes: StepNodeType[]; edges: Edge[] }
export const workflows = pgTable("workflows", {
  id: uuid("id").primaryKey().defaultRandom(),
  orgId: text("org_id").notNull(),
  name: text("name").notNull(),
  graph: jsonb("graph"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
})

// Free workflow runs are granted per Clerk user, independent of the active org.
export const freeWorkflowUsage = pgTable("free_workflow_usage", {
  userId: text("user_id").primaryKey(),
  runCount: integer("run_count").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
})

export type Workflow = typeof workflows.$inferSelect
