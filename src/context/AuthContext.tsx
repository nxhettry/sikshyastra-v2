"use client";
import { createContext } from "react";
import { useQuery } from "@tanstack/react-query";
import { authApi } from "@/app/(auth)/api";
import { usePathname } from "next/navigation";
import { useIsLandingRoute } from "@/hooks/useIsLandingRoute";
import type { CalendarSystem } from "@/lib/calendar";

interface User {
  id: string;
  schoolId: string;
  schoolSlug: string;
  schoolName: string;
  username: string;
  fullname: string;
  email: string;
  phone: string;
  address: string;
  biometricId: string;
  role: string;
  permissions?: string[];
  features?: string[];
  appAccess?: string[];
  calendarSystem?: CalendarSystem;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  const isLanding = useIsLandingRoute();

  // Don't fetch user on auth pages (login, signup, etc.) or the platform
  // console, which uses a completely separate session/cookie.
  const isAuthPage =
    isLanding ||
    pathname?.startsWith("/maintenance") ||
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/signup") ||
    pathname?.startsWith("/platform");

  const { data: user, isLoading, isError, refetch } = useQuery({
    queryKey: ["currentUser"],
    queryFn: async () => {
      try {
        return await authApi.getCurrentUser();
      } catch {
        // 401 is expected when not logged in — return null silently
        return null;
      }
    },
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: false,
    enabled: !isAuthPage,
  });

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        isLoading,
        isError,
        refetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
