import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const convexCli = resolve("node_modules", "convex", "bin", "main.js");
const isProd = process.argv.includes("--prod");

function runConvex(fn, args = {}) {
  const cliArgs = ["run", ...(isProd ? ["--prod"] : []), fn, JSON.stringify(args)];
  const out = execFileSync(process.execPath, [convexCli, ...cliArgs], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  }).trim();
  return out ? JSON.parse(out) : null;
}

console.log("1. Seeding Canisa Aurelia (2 breeds: Golden Retriever & Ciobanesc de Bucovina)...");
const seedResult = runConvex("demoSeed:seedDemoKennel");
console.log("Seed result:", seedResult);

const files = ["cover", "golden", "bucovina", "litter", "media"];
const storageIds = {};

console.log("2. Uploading placeholder images to Convex _storage...");
for (const key of files) {
  const uploadUrl = runConvex("demoSeed:generateUploadUrl");
  const bytes = readFileSync(resolve("public", "demo", `${key}.jpg`));
  const res = await fetch(uploadUrl, {
    method: "POST",
    headers: { "Content-Type": "image/jpeg" },
    body: bytes,
  });
  if (!res.ok) throw new Error(`Upload failed for ${key}: ${res.status}`);
  const { storageId } = await res.json();
  storageIds[key] = storageId;
  console.log(`   Uploaded ${key}.jpg -> ${storageId}`);
}

console.log("3. Attaching images to kennel, breeds, dogs, litters, gallery, and media...");
runConvex("demoSeed:attachDemoImages", storageIds);
console.log("Done! Template database is seeded with placeholder data and images.");
