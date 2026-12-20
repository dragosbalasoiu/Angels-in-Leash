import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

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

function extraImagesIn(dirRel) {
  const absDir = resolve(dirRel);
  return readdirSync(absDir)
    .filter((f) => /\.(jpe?g|png)$/i.test(f))
    .sort()
    .slice(1) // first image was already uploaded as main photo
    .map((f) => join(absDir, f));
}

async function uploadFile(filePath) {
  const uploadUrl = runConvex("angelsSeed:generateUploadUrl");
  const bytes = readFileSync(filePath);
  const res = await fetch(uploadUrl, {
    method: "POST",
    headers: { "Content-Type": "image/jpeg" },
    body: bytes,
  });
  if (!res.ok) throw new Error(`Upload failed for ${filePath}: ${res.status}`);
  const { storageId } = await res.json();
  return storageId;
}

const FOLDERS = {
  golden_camino: "Content/GOLDEN/Angels in Leash Camino de Santiago",
  golden_fifty: "Content/GOLDEN/angels in leash fifty shades of gold",
  golden_last_time: "Content/GOLDEN/Angels in Leash For The Last Time",
  golden_boots: "Content/GOLDEN/angels in leash girl in gold boots",
  golden_style: "Content/GOLDEN/Angels in Leash God Gave Me Style",
  golden_il_divo: "Content/GOLDEN/Angels in Leash Il Divo",
  golden_iluminati: "Content/GOLDEN/Angels in Leash Iluminati",
  golden_kiss: "Content/GOLDEN/Angels in Leash Kiss Kiss Bang Bang",
  golden_dynasty: "Content/GOLDEN/angels in leash legend of a dynasty",
  golden_paris: "Content/GOLDEN/Angels in leash rendezvous in Paris",
  golden_truly: "Content/GOLDEN/Angels in Leash Truly Madly Deeply",
  golden_uplifting: "Content/GOLDEN/angels in leash uplifting paw",
  golden_glitters: "Content/GOLDEN/Glitters Vainqueur de Goliath",
  golden_vivaldi: "Content/GOLDEN/Golden Rose Bay's Vivaldi Viola",
  golden_jasper: "Content/GOLDEN/Jasper de Ria Vela",
  chinese_amadeus: "Content/Chinese/Angels in Leash Amadeus",
  chinese_emperor: "Content/Chinese/Ciao Bella's Emperor Wu Flies Over The Atlantic",
};

const galleries = {};
let total = 0;
for (const [key, dir] of Object.entries(FOLDERS)) {
  const files = extraImagesIn(dir);
  if (files.length === 0) continue;
  galleries[key] = [];
  for (const f of files) {
    galleries[key].push(await uploadFile(f));
    total += 1;
  }
  console.log(`Uploaded ${files.length} extra photos for ${key}`);
}

const res = runConvex("angelsSeed:attachDogGalleries", { galleries });
console.log(`Done! Uploaded ${total} extra photos across ${res.updated} dogs.`);
