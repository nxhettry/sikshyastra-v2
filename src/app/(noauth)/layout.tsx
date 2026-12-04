import { DesktopViewGuard } from "./_components/DesktopViewGuard";
import { NotificationOptIn } from "@/components/pwa/push/NotificationOptIn";

export default function NoAuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DesktopViewGuard>
      {children}
      <NotificationOptIn />
    </DesktopViewGuard>
  );
}
