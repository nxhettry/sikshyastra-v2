import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SCHOOL_MODELS, SHARED_MODELS } from "@/lib/server/core/tenant-models";

const schema = readFileSync(new URL("../../prisma/schema.prisma", import.meta.url), "utf8");
const models = [...schema.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)].map(([, name, body]) => ({
  name: name as string,
  schoolId: /^\s+schoolId\s+String(\?)?\s/m.exec(body as string),
}));

describe("tenant model lists match prisma/schema.prisma", () => {
  it("every model with a required schoolId is school-scoped", () => {
    const required = models.filter((m) => m.schoolId && !m.schoolId[1]).map((m) => m.name).sort();
    expect([...SCHOOL_MODELS].sort()).toEqual(required);
  });

  it("every model with an optional schoolId is shared", () => {
    const optional = models.filter((m) => m.schoolId?.[1]).map((m) => m.name).sort();
    expect([...SHARED_MODELS.keys()].sort()).toEqual(optional);
  });

  it("every school-scoped model with an id is a composite FK target", () => {
    const missing = models
      .filter((m) => SCHOOL_MODELS.has(m.name))
      .filter((m) => {
        const body = new RegExp(`^model ${m.name} \\{([\\s\\S]*?)^\\}`, "m").exec(schema)?.[1] ?? "";
        return /^\s+id\s+/m.test(body) && !body.includes("@@unique([schoolId, id])");
      })
      .map((m) => m.name);
    expect(missing).toEqual([]);
  });
});
