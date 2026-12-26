/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin_blog from "../admin/blog.js";
import type * as admin_breeds from "../admin/breeds.js";
import type * as admin_contracts from "../admin/contracts.js";
import type * as admin_dashboard from "../admin/dashboard.js";
import type * as admin_dogs from "../admin/dogs.js";
import type * as admin_finance from "../admin/finance.js";
import type * as admin_gallery from "../admin/gallery.js";
import type * as admin_health from "../admin/health.js";
import type * as admin_heat from "../admin/heat.js";
import type * as admin_helpers from "../admin/helpers.js";
import type * as admin_litters from "../admin/litters.js";
import type * as admin_media from "../admin/media.js";
import type * as admin_messages from "../admin/messages.js";
import type * as admin_notifications from "../admin/notifications.js";
import type * as admin_owners from "../admin/owners.js";
import type * as admin_pages from "../admin/pages.js";
import type * as admin_pedigree from "../admin/pedigree.js";
import type * as admin_questions from "../admin/questions.js";
import type * as admin_records from "../admin/records.js";
import type * as admin_reviews from "../admin/reviews.js";
import type * as admin_seo from "../admin/seo.js";
import type * as admin_settings from "../admin/settings.js";
import type * as admin_temperament from "../admin/temperament.js";
import type * as admin_waitlist from "../admin/waitlist.js";
import type * as admin_weights from "../admin/weights.js";
import type * as angelsSeed from "../angelsSeed.js";
import type * as auth from "../auth.js";
import type * as blog from "../blog.js";
import type * as breeds from "../breeds.js";
import type * as compat from "../compat.js";
import type * as contact from "../contact.js";
import type * as contracts from "../contracts.js";
import type * as crons from "../crons.js";
import type * as demoSeed from "../demoSeed.js";
import type * as emailAuth from "../emailAuth.js";
import type * as emails from "../emails.js";
import type * as files from "../files.js";
import type * as http from "../http.js";
import type * as kennel from "../kennel.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_contracts from "../lib/contracts.js";
import type * as lib_features from "../lib/features.js";
import type * as lib_heatData from "../lib/heatData.js";
import type * as lib_owners from "../lib/owners.js";
import type * as lib_pedigreeTree from "../lib/pedigreeTree.js";
import type * as lib_seo from "../lib/seo.js";
import type * as lib_slugs from "../lib/slugs.js";
import type * as lib_translations from "../lib/translations.js";
import type * as lib_validate from "../lib/validate.js";
import type * as notifications_collect from "../notifications/collect.js";
import type * as notifications_send from "../notifications/send.js";
import type * as pages from "../pages.js";
import type * as portal_account from "../portal/account.js";
import type * as portal_dogs from "../portal/dogs.js";
import type * as portal_records from "../portal/records.js";
import type * as provisioning from "../provisioning.js";
import type * as publicSite from "../publicSite.js";
import type * as schema_blog from "../schema/blog.js";
import type * as schema_business from "../schema/business.js";
import type * as schema_care from "../schema/care.js";
import type * as schema_dogs from "../schema/dogs.js";
import type * as schema_notifications from "../schema/notifications.js";
import type * as schema_pages from "../schema/pages.js";
import type * as schema_reservations from "../schema/reservations.js";
import type * as schema_seo from "../schema/seo.js";
import type * as schema_site from "../schema/site.js";
import type * as seo from "../seo.js";
import type * as shared_availability from "../shared/availability.js";
import type * as shared_contract from "../shared/contract.js";
import type * as shared_dashboard from "../shared/dashboard.js";
import type * as shared_features from "../shared/features.js";
import type * as shared_finance from "../shared/finance.js";
import type * as shared_heat from "../shared/heat.js";
import type * as shared_i18nPaths from "../shared/i18nPaths.js";
import type * as shared_match from "../shared/match.js";
import type * as shared_notifications from "../shared/notifications.js";
import type * as shared_pageBlocks from "../shared/pageBlocks.js";
import type * as shared_pedigree from "../shared/pedigree.js";
import type * as shared_seo from "../shared/seo.js";
import type * as shared_slug from "../shared/slug.js";
import type * as shared_systemPages from "../shared/systemPages.js";
import type * as shared_theme from "../shared/theme.js";
import type * as shared_validators from "../shared/validators.js";
import type * as shared_weights from "../shared/weights.js";
import type * as sitemap from "../sitemap.js";
import type * as telemetry from "../telemetry.js";
import type * as translations from "../translations.js";
import type * as users from "../users.js";
import type * as waitlist from "../waitlist.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  "admin/blog": typeof admin_blog;
  "admin/breeds": typeof admin_breeds;
  "admin/contracts": typeof admin_contracts;
  "admin/dashboard": typeof admin_dashboard;
  "admin/dogs": typeof admin_dogs;
  "admin/finance": typeof admin_finance;
  "admin/gallery": typeof admin_gallery;
  "admin/health": typeof admin_health;
  "admin/heat": typeof admin_heat;
  "admin/helpers": typeof admin_helpers;
  "admin/litters": typeof admin_litters;
  "admin/media": typeof admin_media;
  "admin/messages": typeof admin_messages;
  "admin/notifications": typeof admin_notifications;
  "admin/owners": typeof admin_owners;
  "admin/pages": typeof admin_pages;
  "admin/pedigree": typeof admin_pedigree;
  "admin/questions": typeof admin_questions;
  "admin/records": typeof admin_records;
  "admin/reviews": typeof admin_reviews;
  "admin/seo": typeof admin_seo;
  "admin/settings": typeof admin_settings;
  "admin/temperament": typeof admin_temperament;
  "admin/waitlist": typeof admin_waitlist;
  "admin/weights": typeof admin_weights;
  angelsSeed: typeof angelsSeed;
  auth: typeof auth;
  blog: typeof blog;
  breeds: typeof breeds;
  compat: typeof compat;
  contact: typeof contact;
  contracts: typeof contracts;
  crons: typeof crons;
  demoSeed: typeof demoSeed;
  emailAuth: typeof emailAuth;
  emails: typeof emails;
  files: typeof files;
  http: typeof http;
  kennel: typeof kennel;
  "lib/auth": typeof lib_auth;
  "lib/contracts": typeof lib_contracts;
  "lib/features": typeof lib_features;
  "lib/heatData": typeof lib_heatData;
  "lib/owners": typeof lib_owners;
  "lib/pedigreeTree": typeof lib_pedigreeTree;
  "lib/seo": typeof lib_seo;
  "lib/slugs": typeof lib_slugs;
  "lib/translations": typeof lib_translations;
  "lib/validate": typeof lib_validate;
  "notifications/collect": typeof notifications_collect;
  "notifications/send": typeof notifications_send;
  pages: typeof pages;
  "portal/account": typeof portal_account;
  "portal/dogs": typeof portal_dogs;
  "portal/records": typeof portal_records;
  provisioning: typeof provisioning;
  publicSite: typeof publicSite;
  "schema/blog": typeof schema_blog;
  "schema/business": typeof schema_business;
  "schema/care": typeof schema_care;
  "schema/dogs": typeof schema_dogs;
  "schema/notifications": typeof schema_notifications;
  "schema/pages": typeof schema_pages;
  "schema/reservations": typeof schema_reservations;
  "schema/seo": typeof schema_seo;
  "schema/site": typeof schema_site;
  seo: typeof seo;
  "shared/availability": typeof shared_availability;
  "shared/contract": typeof shared_contract;
  "shared/dashboard": typeof shared_dashboard;
  "shared/features": typeof shared_features;
  "shared/finance": typeof shared_finance;
  "shared/heat": typeof shared_heat;
  "shared/i18nPaths": typeof shared_i18nPaths;
  "shared/match": typeof shared_match;
  "shared/notifications": typeof shared_notifications;
  "shared/pageBlocks": typeof shared_pageBlocks;
  "shared/pedigree": typeof shared_pedigree;
  "shared/seo": typeof shared_seo;
  "shared/slug": typeof shared_slug;
  "shared/systemPages": typeof shared_systemPages;
  "shared/theme": typeof shared_theme;
  "shared/validators": typeof shared_validators;
  "shared/weights": typeof shared_weights;
  sitemap: typeof sitemap;
  telemetry: typeof telemetry;
  translations: typeof translations;
  users: typeof users;
  waitlist: typeof waitlist;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authGoogle: import("@convex-dev/auth/components/google/_generated/component.js").ComponentApi<"authGoogle">;
};
