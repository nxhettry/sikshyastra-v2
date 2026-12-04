import prisma from "./prisma";
export async function attachStudentClassNames(profiles: Array<any>) {
    const ids = [...new Set<string>(profiles.flatMap(p => p ? [p.classId, p.sectionId].filter(Boolean) : []))];
    if (!ids.length)
        return;
    const classes = await prisma.class.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } });
    const names = new Map(classes.map(c => [c.id, c]));
    for (const p of profiles)
        if (p) {
            p.class = names.get(p.classId) ?? null;
            p.section = names.get(p.sectionId) ?? null;
        }
}
