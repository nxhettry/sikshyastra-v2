import prisma from "../../lib/prisma";

const schoolFeatureModel = (prisma as unknown as { schoolFeature: any }).schoolFeature;

export type SchoolFeatureRecord = {
  featureKey: string;
  enabled: boolean;
  updatedAt: Date;
  updatedBy: string | null;
};

class SchoolFeatureRepository {
  async findAllBySchoolId(schoolId: string): Promise<SchoolFeatureRecord[]> {
    return schoolFeatureModel.findMany({
      where: { schoolId },
      select: { featureKey: true, enabled: true, updatedAt: true, updatedBy: true },
    });
  }

  async upsertMany(
    schoolId: string,
    updates: Array<{ featureKey: string; enabled: boolean; updatedBy?: string }>,
  ): Promise<void> {
    await prisma.$transaction(
      updates.map((update) =>
        schoolFeatureModel.upsert({
          where: { schoolId_featureKey: { schoolId, featureKey: update.featureKey } },
          create: {
            schoolId,
            featureKey: update.featureKey,
            enabled: update.enabled,
            updatedBy: update.updatedBy,
          },
          update: {
            enabled: update.enabled,
            updatedBy: update.updatedBy,
          },
        }),
      ),
    );
  }
}

export const schoolFeatureRepository = new SchoolFeatureRepository();
