"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { LoginInput, LoginResult } from "@/lib/shared/auth";
import { api } from "../api";

/** Signing in is not replayable: no idempotency key. */
export const useLogin = () =>
  useMutation({
    mutationFn: (input: LoginInput) => api<LoginResult>("POST", "/api/auth/login", input, { idempotencyKey: false }),
  });

/** Drops every cached query so nothing of the previous user survives. */
export const useLogout = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<null>("POST", "/api/auth/logout", undefined, { idempotencyKey: false }),
    onSettled: () => queryClient.clear(),
  });
};

/** The page is running as the installed app (home-screen PWA), not in a browser tab. */
export const isInstalledApp = (): boolean =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
