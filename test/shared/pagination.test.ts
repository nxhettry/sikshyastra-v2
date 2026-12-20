import { describe, expect, it } from "vitest";
import { allowedSort, formatSort, listQuerySchema, pageCount, parseSort } from "@/lib/shared/pagination";
import { STATUS_KEYS, STATUS_TONE, isStatusKey } from "@/lib/shared/status";
import en from "@/messages/en.json";

describe("list query", () => {
  it("applies defaults", () => {
    expect(listQuerySchema.parse({})).toEqual({ page: 1, pageSize: 25, sort: [] });
  });

  it("coerces query-string values and parses sort", () => {
    expect(listQuerySchema.parse({ page: "3", pageSize: "50", sort: "name:asc,dueOn:desc", q: " ram " })).toEqual({
      page: 3,
      pageSize: 50,
      sort: [
        { field: "name", direction: "asc" },
        { field: "dueOn", direction: "desc" },
      ],
      q: "ram",
    });
  });

  it("rejects bad pages, sizes and sorts", () => {
    for (const bad of [{ page: "0" }, { pageSize: "501" }, { sort: "name" }, { sort: "name:up" }, { sort: "a:asc,b:asc,c:asc,d:asc" }, { sort: "1x:asc" }]) {
      expect(listQuerySchema.safeParse(bad).success).toBe(false);
    }
  });

  it("round-trips sort and keeps only allowed fields", () => {
    const fields = parseSort("name:asc,secret:desc")!;
    expect(formatSort(fields)).toBe("name:asc,secret:desc");
    expect(formatSort([])).toBeUndefined();
    expect(allowedSort(fields, ["name"] as const)).toEqual([{ field: "name", direction: "asc" }]);
  });

  it("counts pages", () => {
    expect(pageCount(0, 25)).toBe(1);
    expect(pageCount(25, 25)).toBe(1);
    expect(pageCount(26, 25)).toBe(2);
  });
});

describe("status vocabulary", () => {
  it("has a label for every status", () => {
    const labels = en.status as Record<string, string>;
    expect(STATUS_KEYS.filter((k) => !labels[k])).toEqual([]);
  });

  it("recognises only known statuses", () => {
    expect(isStatusKey("paid")).toBe(true);
    expect(isStatusKey("toString")).toBe(false);
    expect(STATUS_TONE.locked).toBe("locked");
  });
});
