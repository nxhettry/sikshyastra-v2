import "server-only";
import { Prisma } from "@/lib/generated/prisma/client";
import { db } from "@/lib/server/core/db";
import { env } from "@/lib/server/core/env";
import { runAsPlatform } from "@/lib/server/core/tenant";

/**
 * Local demo school, so school pages have a host to render on: http://koshivalley.<APP_DOMAIN>.
 * Idempotent; refuses to run in production. Roles, users and module toggles join with 2.5–2.8.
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
  console.warn(`Demo school ready: ${APP_PROTOCOL}://${school.slug}.${APP_DOMAIN}`);
};

seed()
  .catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => db().$disconnect());
