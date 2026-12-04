// SQL expressions below are internal identifiers, never request input.
function naturalKey(expression: string) {
    return `(SELECT array_agg(CASE WHEN part[1] ~ '^[0-9]+$' THEN '0' || lpad(length(COALESCE(NULLIF(ltrim(part[1], '0'), ''), '0'))::text, 10, '0') || COALESCE(NULLIF(ltrim(part[1], '0'), ''), '0') ELSE '1' || lower(part[1]) END ORDER BY ord) FROM regexp_matches(btrim(COALESCE(${expression}, '')), '[0-9]+|[^0-9]+', 'g') WITH ORDINALITY AS pieces(part, ord))`;
}
export function studentOrderSql(profile: string, user = "u") {
    const cls = `(SELECT c."name" FROM "Class" c WHERE c."id" = ${profile}."classId")`;
    const sec = `(SELECT c."name" FROM "Class" c WHERE c."id" = ${profile}."sectionId")`;
    return [naturalKey(cls) + ' ASC NULLS LAST', profile + '."classId" ASC NULLS LAST', naturalKey(sec) + ' ASC NULLS LAST', profile + '."sectionId" ASC NULLS LAST', naturalKey(profile + '."rollNumber"') + ' ASC NULLS LAST', naturalKey(user + '."fullname"') + ' ASC', user + '."id" ASC'].join(', ');
}
