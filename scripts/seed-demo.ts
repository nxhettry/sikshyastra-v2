import "server-only";
import { Prisma } from "@/lib/generated/prisma/client";
import { hashPassword } from "@/lib/server/auth/password";
import { db } from "@/lib/server/core/db";
import { env } from "@/lib/server/core/env";
import { runAsPlatform, runWithSchool } from "@/lib/server/core/tenant";

/**
 * Local demo school, so school pages have a host to render on: http://koshivalley.<APP_DOMAIN>.
 * Idempotent; refuses to run in production. Roles and module toggles join with 2.5–2.8.
 */

const PLAN = { code: "demo", name: "Demo", pricePerYear: new Prisma.Decimal(0), smsPerMonth: 0, modules: [] as string[] };

const SCHOOL = {
  slug: "koshivalley",
  nameEn: "Koshi Valley Technical Institute",
  nameNe: "कोशी भ्याली प्राविधिक शिक्षालय",
  shortName: "Koshi Valley TI",
  ctevtCode: "CTEVT/INST/0458",
  institutionType: "PRIVATE_AFFILIATED",
  addressLine: "Itahari",
  isDemo: true,
} as const;

/** Local sign-in only: the seed refuses production. */
const DEMO_ADMIN = { username: "admin", phone: "+9779800000000", email: "admin@koshivalley.edu.np", password: "Koshi@2083" } as const;

const seedAdmin = (schoolId: string) =>
  runWithSchool(schoolId, async () => {
    const existing = await db().user.findFirst({ where: { username: DEMO_ADMIN.username }, select: { id: true } });
    if (existing) return;
    await db().user.create({
      data: {
        schoolId,
        kind: "STAFF",
        status: "ACTIVE",
        nameEn: "Demo Administrator",
        nameNe: "डेमो प्रशासक",
        username: DEMO_ADMIN.username,
        phone: DEMO_ADMIN.phone,
        email: DEMO_ADMIN.email,
        passwordHash: await hashPassword(DEMO_ADMIN.password),
        passwordChangedAt: new Date(),
      },
    });
  });

const seed = async () => {
  const { NODE_ENV, APP_DOMAIN, APP_PROTOCOL } = env();
  if (NODE_ENV === "production") throw new Error("seed-demo is for local databases only");

  const school = await runAsPlatform(() =>
    db().$transaction(async (tx) => {
      const plan = await tx.plan.upsert({ where: { code: PLAN.code }, update: {}, create: PLAN });
      const school = await tx.school.upsert({
        where: { slug: SCHOOL.slug },
        update: {},
        create: { ...SCHOOL, planId: plan.id, status: "ACTIVE" },
      });
      await tx.schoolSettings.upsert({ where: { schoolId: school.id }, update: {}, create: { schoolId: school.id } });
      return school;
    }),
  );
  await seedAdmin(school.id);
  console.warn(`Demo school ready: ${APP_PROTOCOL}://${school.slug}.${APP_DOMAIN}`);
  console.warn(`Sign in as "${DEMO_ADMIN.username}" (or ${DEMO_ADMIN.phone}) with password ${DEMO_ADMIN.password}`);
};

seed()
  .catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => db().$disconnect());
