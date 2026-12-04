import app from "./app";
import { startCronJobs } from "./src/lib/cron-scheduler";
import { logServerError } from "./src/lib/error-logger";

const PORT = process.env.PORT || 5000;

process.on("unhandledRejection", (reason) => {
  logServerError("process.unhandledRejection", reason);
});

process.on("uncaughtException", (error) => {
  logServerError("process.uncaughtException", error);
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
  // Cron jobs are only started here (not in app.ts) so tests / one-off
  // imports of the express app don't accidentally schedule billing fires.
  startCronJobs();
});
