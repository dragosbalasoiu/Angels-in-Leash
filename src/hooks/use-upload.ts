import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";

/** Uploads one file to Convex storage and returns its storage id. */
export function useUpload() {
  const generateUploadUrl = useMutation(api.files.generateUploadUrl);
  return async (file: File): Promise<Id<"_storage">> => {
    const url = await generateUploadUrl();
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file,
    });
    if (!res.ok) throw new Error("Încărcarea fișierului a eșuat.");
    const body: unknown = await res.json();
    if (typeof body !== "object" || body === null || !("storageId" in body) || typeof body.storageId !== "string") {
      throw new Error("Răspuns neașteptat la încărcare.");
    }
    return body.storageId as Id<"_storage">;
  };
}
