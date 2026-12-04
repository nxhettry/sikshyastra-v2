/**
 * Cron scheduler bootstrap.
 *
 * Registers all node-cron schedules used by the backend. Currently:
 *   - "0 1 1 * *" — Monthly auto-billing, fires on the 1st of every month at
 *                   01:00 local time. The window between 01:00 and the typical
 *                   parent/accountant logins around 08:00 gives us comfortable
 *                   headroom even if a run takes minutes.
 *
 * Behaviour notes:
 *   - The scheduler is mounted only from server.ts (i.e. when the process is
 *     actually serving traffic). Tests and one-off scripts importing app.ts
 *     do NOT start the cron, which avoids accidental billing during CI runs.
 *   - Set ENABLE_CRON=false in .env to disable scheduling entirely (useful
 *     for local development to avoid surprise fires).
 *   - Timezone defaults to the server's local time. If you deploy in a
 *     different region than your school, set CRON_TIMEZONE (e.g. "Asia/
 *     Kathmandu") so the 01:00 fire matches the operator's wall clock.
 */

import { schedule as cronSchedule, ScheduledTask, TaskOptions } from "node-cron";
import { monthlyBillingService } from "../features/accounting/monthly-billing.service";

const MONTHLY_BILLING_SCHEDULE = "0 1 1 * *";

let scheduledTasks: ScheduledTask[] = [];

const runMonthlyBillingJob = async () => {
  const startedAt = new Date();
  console.log(
    `[cron] Monthly billing run starting at ${startedAt.toISOString()}`
  );
  try {
    const results = await monthlyBillingService.runMonthlyBilling();
    for (const result of results) {
      console.log(
        `[cron] Monthly billing complete — month=${result.billingMonth} ` +
          `total=${result.totalAdmissions} success=${result.successCount} ` +
          `skipped=${result.skippedCount} failed=${result.failedCount} ` +
          `alreadyBilled=${result.alreadyBilledCount} ` +
          `amount=${result.totalBilled}`
      );
    }
  } catch (error) {
    console.error("[cron] Monthly billing job crashed:", error);
  }
};

export const startCronJobs = (): void => {
  if (process.env.ENABLE_CRON === "false") {
    console.log("[cron] ENABLE_CRON=false — scheduler disabled.");
    return;
  }

  if (scheduledTasks.length > 0) {
    // Defensive: if startCronJobs is somehow called twice (hot-reload, etc.)
    // tear down old tasks first so we don't double-fire. We don't need to
    // await — the new tasks are scheduled independently and stop() just
    // marks the old ones as no longer firing.
    void stopCronJobs();
  }

  const options: TaskOptions = { name: "monthly-billing" };
  if (process.env.CRON_TIMEZONE) {
    options.timezone = process.env.CRON_TIMEZONE;
  }

  const monthlyBillingTask = cronSchedule(
    MONTHLY_BILLING_SCHEDULE,
    runMonthlyBillingJob,
    options
  );

  scheduledTasks.push(monthlyBillingTask);

  console.log(
    `[cron] Scheduled monthly billing with cron expression "${MONTHLY_BILLING_SCHEDULE}"` +
      (options.timezone ? ` (timezone: ${options.timezone})` : "")
  );
};

export const stopCronJobs = async (): Promise<void> => {
  for (const task of scheduledTasks) {
    await task.stop();
  }
  scheduledTasks = [];
};
