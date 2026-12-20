import { Suspense } from "react";
import { AppProviders } from "@/components/ui/AppProviders";

export default function SchoolLayout({ children }: LayoutProps<"/school">) {
  return (
    <Suspense>
      <AppProviders>{children}</AppProviders>
    </Suspense>
  );
}
