import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";

const convexCli = resolve("node_modules", "convex", "bin", "main.js");
const isProd = process.argv.includes("--prod");
const isReset = process.argv.includes("--reset");

function runConvex(fn, args = {}) {
  const cliArgs = ["run", ...(isProd ? ["--prod"] : []), fn, JSON.stringify(args)];
  const out = execFileSync(process.execPath, [convexCli, ...cliArgs], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  }).trim();
  return out ? JSON.parse(out) : null;
}

function contentType(filePath) {
  const ext = extname(filePath).toLowerCase();
  return ext === ".png" ? "image/png" : "image/jpeg";
}

function firstImageIn(dirRel) {
  const absDir = resolve(dirRel);
  const files = readdirSync(absDir)
    .filter((f) => /\.(jpe?g|png)$/i.test(f))
    .sort();
  if (files.length === 0) throw new Error(`No images found in ${dirRel}`);
  return join(absDir, files[0]);
}

async function uploadFile(filePath) {
  const uploadUrl = runConvex("angelsSeed:generateUploadUrl");
  const bytes = readFileSync(filePath);
  const res = await fetch(uploadUrl, {
    method: "POST",
    headers: { "Content-Type": contentType(filePath) },
    body: bytes,
  });
  if (!res.ok) throw new Error(`Upload failed for ${filePath}: ${res.status}`);
  const { storageId } = await res.json();
  return storageId;
}

if (isReset) {
  console.log("0. Clearing existing kennel data...");
  const cleared = runConvex("demoSeed:clearAllData");
  console.log("Cleared:", cleared);
}

console.log("1. Seeding Angels in Leash (3 breeds, 23 dogs, bilingual pages & waitlist)...");
const seedResult = runConvex("angelsSeed:seedAngelsKennel");
console.log("Seed result:", { seeded: seedResult.seeded, kennelId: seedResult.kennelId });

if (!seedResult.seeded) {
  console.log("Kennel already exists. Pass --reset to replace existing data.");
  process.exit(0);
}

console.log("2. Uploading brand logo, cover, and breed covers...");
const logo = await uploadFile(resolve("public", "brand", "logo.png"));
const cover = await uploadFile(resolve("Content", "Cover image.jpeg"));
const breedCovers = {
  golden: await uploadFile(resolve("Content", "Culori.jpg")),
  poodle: await uploadFile(resolve("Content", "POODLE", "Amore Veritas Vivien .jpg")),
  chinese: await uploadFile(resolve("Content", "Chinese", "Coromar Baby Sophie.jpg")),
};

const DOG_FILES = {
  golden_camino: firstImageIn("Content/GOLDEN/Angels in Leash Camino de Santiago"),
  golden_fifty: firstImageIn("Content/GOLDEN/angels in leash fifty shades of gold"),
  golden_last_time: firstImageIn("Content/GOLDEN/Angels in Leash For The Last Time"),
  golden_boots: firstImageIn("Content/GOLDEN/angels in leash girl in gold boots"),
  golden_style: firstImageIn("Content/GOLDEN/Angels in Leash God Gave Me Style"),
  golden_il_divo: firstImageIn("Content/GOLDEN/Angels in Leash Il Divo"),
  golden_iluminati: firstImageIn("Content/GOLDEN/Angels in Leash Iluminati"),
  golden_kiss: firstImageIn("Content/GOLDEN/Angels in Leash Kiss Kiss Bang Bang"),
  golden_dynasty: firstImageIn("Content/GOLDEN/angels in leash legend of a dynasty"),
  golden_paris: firstImageIn("Content/GOLDEN/Angels in leash rendezvous in Paris"),
  golden_truly: firstImageIn("Content/GOLDEN/Angels in Leash Truly Madly Deeply"),
  golden_uplifting: firstImageIn("Content/GOLDEN/angels in leash uplifting paw"),
  golden_glitters: firstImageIn("Content/GOLDEN/Glitters Vainqueur de Goliath"),
  golden_vivaldi: firstImageIn("Content/GOLDEN/Golden Rose Bay's Vivaldi Viola"),
  golden_jasper: firstImageIn("Content/GOLDEN/Jasper de Ria Vela"),

  poodle_vivien: resolve("Content/POODLE/Amore Veritas Vivien .jpg"),
  poodle_nabbi: resolve("Content/POODLE/Elite Pom Nabbi.jpg"),
  poodle_candy: resolve("Content/POODLE/Legends of a Dynasty A'Candy.jpg"),
  poodle_zubi: resolve("Content/POODLE/Legends of a Dynasty A'Zubi.jpg"),

  chinese_amadeus: firstImageIn("Content/Chinese/Angels in Leash Amadeus"),
  chinese_emperor: firstImageIn("Content/Chinese/Ciao Bella's Emperor Wu Flies Over The Atlantic"),
  chinese_sophie: resolve("Content/Chinese/Coromar Baby Sophie.jpg"),
  chinese_marilyn: resolve("Content/Chinese/Valkrest Marilyn Monroe.jpg"),
};

console.log(`3. Uploading photos for ${Object.keys(DOG_FILES).length} dogs...`);
const dogPhotos = {};
for (const [key, path] of Object.entries(DOG_FILES)) {
  dogPhotos[key] = await uploadFile(path);
  console.log(`   Uploaded ${key}`);
}

console.log("4. Uploading gallery photos...");
const randomDir = resolve("Content", "Poze random");
const randomFiles = readdirSync(randomDir)
  .filter((f) => /\.(jpe?g|png)$/i.test(f) && statSync(join(randomDir, f)).size > 10_000)
  .sort()
  .slice(0, 12);

const gallery = [
  {
    image: breedCovers.golden,
    captionRo: "Angels in Leash — Golden Retriever",
    captionEn: "Angels in Leash — Golden Retriever",
  },
];
for (const file of randomFiles) {
  const image = await uploadFile(join(randomDir, file));
  gallery.push({
    image,
    captionRo: "Angels in Leash — momente din canisă",
    captionEn: "Angels in Leash — kennel moments",
  });
}

console.log("5. Attaching all uploaded images...");
await runConvex("angelsSeed:attachAngelsImages", {
  logo,
  cover,
  breedCovers,
  dogPhotos,
  gallery,
});

console.log("Done! Angels in Leash is seeded and ready.");
