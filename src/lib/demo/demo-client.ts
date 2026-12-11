import { getFunctionName, type FunctionReference } from "convex/server";
import type { GenericId } from "convex/values";
import { convexTest, type TestConvex } from "convex-test";
import { internal } from "@/convex/_generated/api.js";
import type { DataModel } from "@/convex/_generated/dataModel";
import schema from "@/convex/schema.ts";
import { modules } from "@/convex/test.setup.ts";
import {
  blobToDataUrl,
  clearDemoSnapshot,
  dataUrlToBlob,
  getSchemaTableNames,
  loadDemoSnapshot,
  remapIds,
  saveDemoSnapshot,
  type DemoSnapshot,
  type StorageEntry,
} from "./demo-db.ts";

const FAKE_STORAGE_PREFIX = "https://some-deployment.convex.cloud/api/storage/";
const FAKE_UPLOAD_PREFIX = "https://some-deployment.convex.cloud/api/storage/upload";

const DEMO_IDENTITY = {
  tokenIdentifier: "demo|breeder",
  name: "Canisa Aurelia (Demo)",
  email: "demo@ethicalbreeders.app",
  emailVerified: true,
};

type WatchEntry = {
  func: FunctionReference<"query">;
  args: Record<string, unknown>;
  result: unknown;
  error: unknown;
  listeners: Set<() => void>;
};

function serializeKey(func: FunctionReference<"query">, args: Record<string, unknown>): string {
  return `${getFunctionName(func)}|${JSON.stringify(args ?? {})}`;
}

/**
 * Browser-local ConvexReactClient backed by `convex-test` + `IndexedDB`.
 * All mutations stay strictly in the visitor's browser with zero server writes.
 */
export class DemoConvexClient {
  url = "https://demo-local.convex.cloud";
  private t: TestConvex<typeof schema>;
  private readyPromise: Promise<void>;
  private queue: Promise<unknown> = Promise.resolve();
  private watches = new Map<string, WatchEntry>();
  private urlMap = new Map<string, string>();
  private storageEntries = new Map<string, StorageEntry>();
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private fetchPatched = false;

  constructor() {
    this.t = convexTest(schema, modules);
    this.patchFetchForUploads();
    this.readyPromise = this.enqueue(() => this.bootstrap());
  }

  private enqueue<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.queue.then(fn, fn);
    this.queue = next.catch(() => undefined);
    return next;
  }

  private patchFetchForUploads() {
    if (this.fetchPatched || typeof window === "undefined") return;
    this.fetchPatched = true;
    const origFetch = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.startsWith(FAKE_UPLOAD_PREFIX) && init?.method?.toUpperCase() === "POST") {
        const body = init.body;
        const blob =
          body instanceof Blob
            ? body
            : new Blob([body as BlobPart], {
                type:
                  (init.headers as Record<string, string> | undefined)?.["Content-Type"] ??
                  "application/octet-stream",
              });
        const storageId = await this.enqueue(() => this.storeBlob(blob));
        this.scheduleSave();
        return new Response(JSON.stringify({ storageId }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return origFetch(input, init);
    };
  }

  private async storeBlob(blob: Blob, overrideDisplayUrl?: string): Promise<GenericId<"_storage">> {
    const dataUrl = overrideDisplayUrl ?? (await blobToDataUrl(blob));
    const { storageId, fakeUrl } = await this.t.run(async (ctx) => {
      const id = await ctx.storage.store(blob);
      const url = await ctx.storage.getUrl(id);
      return { storageId: id, fakeUrl: url ?? "" };
    });
    if (fakeUrl) {
      this.urlMap.set(fakeUrl, dataUrl);
    }
    this.storageEntries.set(storageId, {
      storageId,
      dataUrl,
      contentType: blob.type || "application/octet-stream",
      fakeUrl,
    });
    return storageId;
  }

  private async bootstrap() {
    const snapshot = await loadDemoSnapshot();
    if (snapshot) {
      await this.restoreSnapshot(snapshot);
      return;
    }
    await this.seedFresh();
  }

  private async seedFresh() {
    const authed = this.t.withIdentity(DEMO_IDENTITY);
    await authed.mutation(internal.demoSeed.seedDemoKennel, {});
    await this.t.run(async (ctx) => {
      const existing = await ctx.db
        .query("users")
        .withIndex("by_token", (q) => q.eq("tokenIdentifier", DEMO_IDENTITY.tokenIdentifier))
        .first();
      if (!existing) {
        await ctx.db.insert("users", {
          tokenIdentifier: DEMO_IDENTITY.tokenIdentifier,
          name: DEMO_IDENTITY.name,
          email: DEMO_IDENTITY.email,
          emailVerificationTime: Date.now(),
          role: "breeder",
        });
      }
    });

    if (typeof window !== "undefined") {
      const files = ["cover", "golden", "bucovina", "litter", "media"] as const;
      const storageIds: Partial<Record<(typeof files)[number], GenericId<"_storage">>> = {};
      for (const key of files) {
        try {
          const res = await fetch(`/demo/${key}.jpg`);
          if (!res.ok) continue;
          const blob = await res.blob();
          storageIds[key] = await this.storeBlob(blob, `/demo/${key}.jpg`);
        } catch {
          // Ignore missing static file during non-browser tests
        }
      }
      await authed.mutation(internal.demoSeed.attachDemoImages, storageIds);
      await this.persistSnapshotNow();
    }
  }

  private async restoreSnapshot(snapshot: DemoSnapshot) {
    const idMap = new Map<string, string>();
    for (const item of snapshot.storage) {
      const blob = await dataUrlToBlob(item.dataUrl, item.contentType);
      const newId = await this.storeBlob(blob, item.dataUrl);
      idMap.set(item.oldId, newId);
    }

    const tableNames = getSchemaTableNames();
    const inserted: Array<{ table: string; newId: string; raw: Record<string, unknown> }> = [];

    await this.t.run(async (ctx) => {
      for (const table of tableNames) {
        const rows = snapshot.tables[table] ?? [];
        for (const row of rows) {
          const oldId = String(row._id);
          const { _id: _omitId, _creationTime: _omitCt, ...rest } = row;
          const newId = await ctx.db.insert(table as keyof DataModel, rest as never);
          idMap.set(oldId, newId);
          inserted.push({ table, newId, raw: rest });
        }
      }
      for (const item of inserted) {
        const remapped = remapIds(item.raw, idMap);
        await ctx.db.replace(item.table as keyof DataModel, item.newId as never, remapped as never);
      }
    });
  }

  private async persistSnapshotNow() {
    const tables: Record<string, Array<Record<string, unknown>>> = {};
    const tableNames = getSchemaTableNames();
    await this.t.run(async (ctx) => {
      for (const table of tableNames) {
        tables[table] = (await ctx.db.query(table as keyof DataModel).collect()) as Array<
          Record<string, unknown>
        >;
      }
    });
    const storage = [...this.storageEntries.values()].map((s) => ({
      oldId: s.storageId,
      dataUrl: s.dataUrl,
      contentType: s.contentType,
    }));
    await saveDemoSnapshot({ tables, storage });
  }

  private scheduleSave() {
    if (typeof window === "undefined") return;
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      void this.enqueue(() => this.persistSnapshotNow());
    }, 150);
  }

  private rewriteStorageUrls<T>(value: T): T {
    if (typeof value === "string") {
      if (value.startsWith(FAKE_STORAGE_PREFIX)) {
        return (this.urlMap.get(value) ?? value) as unknown as T;
      }
      return value;
    }
    if (Array.isArray(value)) {
      return value.map((item) => this.rewriteStorageUrls(item)) as unknown as T;
    }
    if (value && typeof value === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        out[k] = this.rewriteStorageUrls(v);
      }
      return out as T;
    }
    return value;
  }

  async resetDemo(): Promise<void> {
    await clearDemoSnapshot();
    this.urlMap.clear();
    this.storageEntries.clear();
    this.t = convexTest(schema, modules);
    await this.enqueue(() => this.seedFresh());
    await this.refreshAllWatches();
  }

  private async refreshAllWatches() {
    for (const entry of this.watches.values()) {
      try {
        const res = await this.runQueryRaw(entry.func, entry.args);
        entry.result = res;
        entry.error = undefined;
      } catch (err) {
        entry.error = err;
      }
      for (const cb of entry.listeners) cb();
    }
  }

  private async runQueryRaw(func: FunctionReference<"query">, args: Record<string, unknown>) {
    await this.readyPromise;
    return await this.enqueue(async () => {
      const authed = this.t.withIdentity(DEMO_IDENTITY);
      const raw = await authed.query(func, args ?? {});
      return this.rewriteStorageUrls(raw);
    });
  }

  async query(func: FunctionReference<"query">, args: Record<string, unknown> = {}) {
    const res = await this.runQueryRaw(func, args);
    const key = serializeKey(func, args);
    const existing = this.watches.get(key);
    if (existing) {
      existing.result = res;
      existing.error = undefined;
    }
    return res;
  }

  async consistentQuery(func: FunctionReference<"query">, args: Record<string, unknown> = {}) {
    return await this.query(func, args);
  }

  async mutation(func: FunctionReference<"mutation">, args: Record<string, unknown> = {}) {
    await this.readyPromise;
    const res = await this.enqueue(async () => {
      const authed = this.t.withIdentity(DEMO_IDENTITY);
      const raw = await authed.mutation(func, args ?? {});
      return this.rewriteStorageUrls(raw);
    });
    this.scheduleSave();
    await this.refreshAllWatches();
    return res;
  }

  async action(func: FunctionReference<"action">, args: Record<string, unknown> = {}) {
    await this.readyPromise;
    const res = await this.enqueue(async () => {
      const authed = this.t.withIdentity(DEMO_IDENTITY);
      const raw = await authed.action(func, args ?? {});
      return this.rewriteStorageUrls(raw);
    });
    this.scheduleSave();
    await this.refreshAllWatches();
    return res;
  }

  watchQuery(
    func: FunctionReference<"query">,
    args: Record<string, unknown> = {},
  ) {
    const key = serializeKey(func, args);
    let entry = this.watches.get(key);
    if (!entry) {
      entry = { func, args, result: undefined, error: undefined, listeners: new Set() };
      this.watches.set(key, entry);
      void this.runQueryRaw(func, args).then(
        (res) => {
          entry!.result = res;
          entry!.error = undefined;
          for (const cb of entry!.listeners) cb();
        },
        (err) => {
          entry!.error = err;
          for (const cb of entry!.listeners) cb();
        },
      );
    }
    return {
      onUpdate: (cb: () => void) => {
        entry!.listeners.add(cb);
        return () => {
          entry!.listeners.delete(cb);
          if (entry!.listeners.size === 0) {
            this.watches.delete(key);
          }
        };
      },
      localQueryResult: () => {
        if (entry!.error) throw entry!.error;
        return entry!.result;
      },
      journal: () => undefined,
    };
  }

  // Stubs expected by ConvexProvider / ConvexAuthProvider if invoked
  setAuth(_fetchToken: unknown, onChange?: (isAuthenticated: boolean) => void) {
    onChange?.(true);
  }
  clearAuth() {}
  close() {
    return Promise.resolve();
  }
}

let sharedDemoClient: DemoConvexClient | null = null;

export function getDemoConvexClient(): DemoConvexClient {
  if (!sharedDemoClient) {
    sharedDemoClient = new DemoConvexClient();
  }
  return sharedDemoClient;
}
