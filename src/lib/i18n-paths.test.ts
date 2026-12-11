import { describe, expect, it } from "vitest";
import {
  isEnglishPath,
  isTranslatablePublicPath,
  toEnglishPath,
  toLocalePath,
  toRomanianPath,
} from "@/convex/shared/i18nPaths.ts";

describe("RO <-> EN public path mapping", () => {
  it("maps static routes bidirectionally", () => {
    expect(toEnglishPath("/")).toBe("/en");
    expect(toRomanianPath("/en")).toBe("/");
    expect(toEnglishPath("/ghiduri")).toBe("/en/guides");
    expect(toRomanianPath("/en/guides")).toBe("/ghiduri");
    expect(toEnglishPath("/lista-asteptare")).toBe("/en/waitlist");
    expect(toRomanianPath("/en/waitlist")).toBe("/lista-asteptare");
    expect(toEnglishPath("/chestionar-compatibilitate")).toBe("/en/compatibility-test");
    expect(toRomanianPath("/en/compatibility-test")).toBe("/chestionar-compatibilitate");
  });

  it("maps dynamic routes bidirectionally", () => {
    expect(toEnglishPath("/ghiduri/caracter-si-temperament")).toBe("/en/guides/caracter-si-temperament");
    expect(toRomanianPath("/en/guides/caracter-si-temperament")).toBe("/ghiduri/caracter-si-temperament");
    expect(toEnglishPath("/caini/harap")).toBe("/en/dogs/harap");
    expect(toRomanianPath("/en/dogs/harap")).toBe("/caini/harap");
    expect(toEnglishPath("/fatari/cuibul-e")).toBe("/en/litters/cuibul-e");
    expect(toRomanianPath("/en/litters/cuibul-e")).toBe("/fatari/cuibul-e");
    expect(toEnglishPath("/rase/ciobanesc-romanesc-corb")).toBe("/en/breeds/ciobanesc-romanesc-corb");
    expect(toRomanianPath("/en/breeds/ciobanesc-romanesc-corb")).toBe("/rase/ciobanesc-romanesc-corb");
  });

  it("identifies non-translatable admin/portal/auth routes", () => {
    expect(isEnglishPath("/en/guides")).toBe(true);
    expect(isEnglishPath("/admin/ghiduri")).toBe(false);
    expect(isTranslatablePublicPath("/admin/ghiduri")).toBe(false);
    expect(isTranslatablePublicPath("/portal")).toBe(false);
    expect(isTranslatablePublicPath("/auth/sign-in")).toBe(false);
    expect(toLocalePath("/ghiduri/pret-pui", "en")).toBe("/en/guides/pret-pui");
    expect(toLocalePath("/en/guides/pret-pui", "ro")).toBe("/ghiduri/pret-pui");
  });
});
