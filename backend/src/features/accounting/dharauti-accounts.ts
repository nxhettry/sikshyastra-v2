import { getCurrentSchoolId } from "../../lib/tenant-context";

export const DHARAUTI_DEFAULT_ACCOUNTS = [
  { code: "2150", name: "Student Security Deposits (Dharauti)", nameNp: "विद्यार्थी धरौटी", type: "LIABILITY", subType: "PAYABLE", parentCode: "2100", isSystem: true },
  { code: "4450", name: "Forfeited Deposits Income", nameNp: "जफत धरौटी आम्दानी", type: "INCOME", subType: "OTHER_INCOME", parentCode: "4400", isSystem: true },
] as const;

/** Add only missing Dharauti defaults to an already configured school chart.
 * Runs inside the posting transaction; never overwrites or reactivates an account.
 */
export async function ensureDharautiAccount(tx: any, code: string) {
  const definition = DHARAUTI_DEFAULT_ACCOUNTS.find(account => account.code === code);
  if (!definition) return null;
  const existing = await tx.account.findFirst({ where: { code } });
  if (existing) return existing.isActive ? existing : null;

  const parent = await tx.account.findFirst({
    where: { code: definition.parentCode, isActive: true, type: definition.type },
  });
  if (!parent) return null;

  const { parentCode: _parentCode, ...data } = definition;
  const schoolId = getCurrentSchoolId();
  const account = await tx.account.upsert({
    where: { schoolId_code: { schoolId, code } },
    update: {},
    create: { ...data, schoolId, parentId: parent.id, isActive: true },
  });
  return account.isActive ? account : null;
}
