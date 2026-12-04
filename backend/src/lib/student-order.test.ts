import assert from "node:assert/strict";
import { test } from "node:test";
import { Client } from "pg";
import { compareStudentOrder, type StudentOrder } from "./student-order";
import { studentOrderSql } from "./student-order-sql";
const records: StudentOrder[] = Array.from({ length: 205 }, (_, i) => ({ id: String(i), name: i % 2 ? "Amy" : "Zoe", classId: i % 3 ? "c2" : "c10", className: i % 3 ? "Class 2" : "Class 10", sectionId: i % 4 ? "s2" : "s10", sectionName: i % 4 ? "Section 2" : "Section 10", roll: ["10", "2", "01", "1", "A10", "A2", null, "  "][i % 8] }));
records.push({ id: "unassigned", name: "Amy", roll: "1" });
test("class and section groups use natural order, missing classes last", () => {
    const sorted = [...records].sort(compareStudentOrder);
    assert.equal(sorted[0].className, "Class 2");
    assert.equal(sorted[sorted.length - 1]?.id, "unassigned");
    assert.equal(compareStudentOrder({ id: "a", name: "Amy", roll: " 01 " }, { id: "b", name: "Amy", roll: "1" }), -1);
    assert.ok(compareStudentOrder({ id: "a", name: "Amy", roll: null }, { id: "b", name: "Zoe", roll: "10" }) > 0);
});
test("SQL matches shared ordering across pages without writes", { skip: !process.env.DATABASE_URL }, async () => {
    const client = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000 });
    await client.connect();
    try {
        await client.query("BEGIN READ ONLY");
        const params: unknown[] = [];
        const values = records.map(r => { const start = params.length; params.push(r.id, r.name, r.roll ?? null, r.classId ?? null, r.sectionId ?? null); return "(" + [1, 2, 3, 4, 5].map(i => "$" + (start + i) + "::text").join(",") + ")"; }).join(",");
        const base = `WITH "Class"(id,name) AS (VALUES ('c2','Class 2'),('c10','Class 10'),('s2','Section 2'),('s10','Section 10')), sp(id,fullname,"rollNumber","classId","sectionId") AS (VALUES ${values}), u AS (SELECT id,fullname FROM sp) SELECT sp.id FROM sp JOIN u USING(id) ORDER BY ${studentOrderSql("sp")}`;
        const ids: string[] = [];
        for (const offset of [0, 100, 200]) {
            const result = await client.query(base + ' LIMIT 100 OFFSET ' + offset, params);
            ids.push(...result.rows.map(r => r.id));
        }
        assert.deepEqual(ids, [...records].sort(compareStudentOrder).map(r => r.id));
        assert.equal(new Set(ids).size, records.length);
    }
    finally {
        await client.query("ROLLBACK");
        await client.end();
    }
});
