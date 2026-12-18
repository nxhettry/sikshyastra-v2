import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import ne from "@/messages/ne.json";
import { mergeMessages } from "@/lib/server/i18n/messages";

type Tree = { [key: string]: string | Tree };

const flatten = (tree: Tree, prefix = ""): Map<string, string> => {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") out.set(path, value);
    else for (const [k, v] of flatten(value, path)) out.set(k, v);
  }
  return out;
};

const placeholders = (message: string) => [...message.matchAll(/\{\s*(\w+)/g)].map((m) => m[1]).sort();

const english = flatten(en);
const nepali = flatten(ne);

describe("message catalogues", () => {
  it("Nepali has every English key", () => {
    expect([...english.keys()].filter((k) => !nepali.has(k))).toEqual([]);
  });

  it("Nepali has no keys English lacks", () => {
    expect([...nepali.keys()].filter((k) => !english.has(k))).toEqual([]);
  });

  it("translations keep the same ICU arguments", () => {
    const mismatched = [...english].filter(([key, msg]) => {
      const other = nepali.get(key);
      return other !== undefined && placeholders(msg).join() !== placeholders(other).join();
    });
    expect(mismatched.map(([key]) => key)).toEqual([]);
  });

  it("has no empty messages", () => {
    expect([...english, ...nepali].filter(([, msg]) => !msg.trim()).map(([key]) => key)).toEqual([]);
  });
});

describe("mergeMessages", () => {
  it("falls back to the base for missing nested keys", () => {
    expect(mergeMessages({ a: { x: "X", y: "Y" }, b: "B" }, { a: { x: "क" } })).toEqual({
      a: { x: "क", y: "Y" },
      b: "B",
    });
  });
});
