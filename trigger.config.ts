import { defineConfig } from "@trigger.dev/sdk";
import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV ?? "production",
});

export default defineConfig({
  project: "proj_huwafrifnjlufyfqdzyb",
  runtime: "node-24",
  logLevel: "log",
  // The max compute seconds a task is allowed to run. If the task run exceeds this duration, it will be stopped.
  // You can override this on an individual task.
  // See https://trigger.dev/docs/runs/max-duration
  maxDuration: 3600,
  retries: {
    enabledInDev: true,
    default: {
      maxAttempts: 3,
      minTimeoutInMs: 1000,
      maxTimeoutInMs: 10000,
      factor: 2,
      randomize: true,
    },
  },
  dirs: ["features"],
  onFailure: async ({ error, ctx }) => {
    Sentry.withScope((scope) => {
      scope.setTag("trigger.task_id", ctx.task.id);
      scope.setTag("trigger.run_id", ctx.run.id);
      Sentry.captureException(error);
    });
    await Sentry.flush(2_000);
  },
});
