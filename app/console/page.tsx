import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

async function Welcome() {
  const t = await getTranslations("app");
  return (
    <>
      <h1>{t("name")}</h1>
      <p>{t("underConstruction")}</p>
    </>
  );
}

export default function ConsoleHomePage() {
  return (
    <main style={{ fontFamily: "var(--font-geist-sans)", padding: "4rem", color: "#02367b" }}>
      <Suspense>
        <Welcome />
      </Suspense>
    </main>
  );
}
