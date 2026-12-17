// Creates (or updates) the QStash schedule that calls the sweep job every 5 minutes.
// Run once after deploying:  npm run setup:sweep
// Reads QSTASH_URL, QSTASH_TOKEN and APP_URL from .env. Safe to run again: the fixed scheduleId updates it.
import { Client } from "@upstash/qstash";

const { QSTASH_URL = "https://qstash.upstash.io", QSTASH_TOKEN, APP_URL } = process.env;
if (!QSTASH_TOKEN || !APP_URL) {
  console.error("QSTASH_TOKEN and APP_URL must be set in .env");
  process.exit(1);
}

const destination = `${APP_URL.replace(/\/$/, "")}/api/jobs/sweep`;
const client = new Client({ baseUrl: QSTASH_URL, token: QSTASH_TOKEN });
const { scheduleId } = await client.schedules.create({
  scheduleId: "jac-sweep",
  destination,
  cron: "*/5 * * * *",
  retries: 1,
  label: "sweep",
});
console.log(`Sweep schedule "${scheduleId}" calls ${destination} every 5 minutes.`);
