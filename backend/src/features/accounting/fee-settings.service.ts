import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import type { FeeSettingsInput } from "./fee-settings.dto";

const db = prisma as any;
const FIELDS = { feeDueDays: true, creditNotePrefix: true, refundPrefix: true } as const;

class FeeSettingsService {
  get() {
    return db.school.findUnique({ where: { id: getCurrentSchoolId() }, select: FIELDS });
  }

  /** Pay-by dates of upcoming installments follow on their next rebuild; billed ones keep theirs. */
  update(data: FeeSettingsInput, actorId: string) {
    return db.school.update({
      where: { id: getCurrentSchoolId() },
      data: { ...data, updatedBy: actorId },
      select: FIELDS,
    });
  }
}

export const feeSettingsService = new FeeSettingsService();
