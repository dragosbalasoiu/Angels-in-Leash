import { defineSchema } from "convex/server";
import { blogTables } from "./schema/blog";
import { businessTables } from "./schema/business";
import { careTables } from "./schema/care";
import { dogTables } from "./schema/dogs";
import { notificationTables } from "./schema/notifications";
import { pageTables } from "./schema/pages";
import { reservationTables } from "./schema/reservations";
import { seoTables } from "./schema/seo";
import { siteTables } from "./schema/site";

export default defineSchema({
  ...siteTables,
  ...dogTables,
  ...careTables,
  ...reservationTables,
  ...businessTables,
  ...notificationTables,
  ...blogTables,
  ...pageTables,
  ...seoTables,
});
