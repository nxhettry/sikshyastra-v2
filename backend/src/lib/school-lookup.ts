import prisma from "./prisma";

// School is not tenant-scoped (it IS the tenant), so this is safe to call
// outside any tenant context — it's how a tenant context gets resolved in
// the first place (login, unauthenticated device sync, etc.).
export const findSchoolBySlug = (slug: string) => {
  return prisma.school.findUnique({ where: { slug: slug.trim().toLowerCase() } });
};
