import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Once a day, 06:00 UTC (morning in Romania). Cheap: indexed, bounded reads, and it exits early when nothing is due.
crons.daily("send due notifications", { hourUTC: 6, minuteUTC: 17 }, internal.notifications.send.runDaily, {});

export default crons;
