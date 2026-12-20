import { Suspense } from "react";
import { AppProviders } from "@/components/ui/AppProviders";

export default function ConsoleLayout({ children }: LayoutProps<"/console">) {
  return (
    <Suspense>
      <AppProviders>{children}</AppProviders>
    </Suspense>
  );
}
