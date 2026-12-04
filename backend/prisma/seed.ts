// Local dev bootstrap: creates one platform admin + one demo school (with its
// principal user, chart of accounts, and default library settings) so
// `npx prisma db seed` / `prisma migrate dev` leaves behind a fully usable
// dev environment. Goes through the exact same provisionSchool/
// provisionPlatformAdmin functions the platform console uses in production —
// no separate/duplicated bootstrap logic to drift out of sync.
import { provisionPlatformAdmin, provisionSchool } from "../src/features/platform/provisioning";

const PLATFORM_ADMIN_EMAIL = "dev.nxhettry@gmail.com";
const PLATFORM_ADMIN_PASSWORD = "Celerioxl12@";

const DEMO_SCHOOL_SLUG = "demo";
const DEMO_SCHOOL_NAME = "Demo School";
const DEMO_PRINCIPAL_USERNAME = "principal";
const DEMO_PRINCIPAL_PASSWORD = "Celerioxl12@";
const DEMO_PRINCIPAL_PHONE = "9800000000";

async function main() {
  const platformAdmin = await provisionPlatformAdmin({
    email: PLATFORM_ADMIN_EMAIL,
    fullname: "Platform Admin",
    password: PLATFORM_ADMIN_PASSWORD,
  });
  console.log(`Platform admin ready: ${platformAdmin.email}`);

  try {
    const school = await provisionSchool({
      slug: DEMO_SCHOOL_SLUG,
      schoolName: DEMO_SCHOOL_NAME,
      principalFullname: "Principal",
      principalUsername: DEMO_PRINCIPAL_USERNAME,
      principalPassword: DEMO_PRINCIPAL_PASSWORD,
      principalEmail: PLATFORM_ADMIN_EMAIL,
      principalPhone: DEMO_PRINCIPAL_PHONE,
    });
    console.log(
      `Demo school ready: slug="${school.slug}" — log in with username="${DEMO_PRINCIPAL_USERNAME}"`
    );
  } catch (error) {
    const statusCode = (error as { statusCode?: number }).statusCode;
    if (statusCode === 409) {
      console.log(`Demo school "${DEMO_SCHOOL_SLUG}" already exists — skipping.`);
    } else {
      throw error;
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  });
