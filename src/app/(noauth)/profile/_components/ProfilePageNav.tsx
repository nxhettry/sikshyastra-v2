"use client";

import { useAuth } from "@/hooks/useAuth";
import { BottomNav } from "../../_components/BottomNav";

export function ProfilePageNav() {
  const { user } = useAuth();
  return <BottomNav userRole={user?.role} />;
}
