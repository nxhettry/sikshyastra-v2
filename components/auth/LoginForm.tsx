"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Anchor, Button, Checkbox, PasswordInput, Stack, TextInput, Title } from "@mantine/core";
import { IconAlertCircle } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { memo, useCallback, useMemo } from "react";
import { useForm } from "react-hook-form";
import { ApiError } from "@/lib/client/api";
import { isInstalledApp, useLogin } from "@/lib/client/hooks/use-auth";
import { ACCOUNT_DISABLED, type LoginInput, loginSchema } from "@/lib/shared/auth";

type Translate = ReturnType<typeof useTranslations>;

const minutes = (seconds: number | null) => Math.max(1, Math.ceil((seconds ?? 60) / 60));

/** API answer → message in the reader's language. */
const loginErrorText = (err: unknown, t: Translate, tErrors: Translate): string => {
  if (!(err instanceof ApiError)) return tErrors("generic");
  switch (err.code) {
    case "UNAUTHENTICATED":
    case "VALIDATION":
      return t("errors.invalid");
    case "LOCKED":
      return t("errors.locked", { minutes: minutes(err.retryAfter) });
    case "RATE_LIMITED":
      return t("errors.rateLimited", { minutes: minutes(err.retryAfter) });
    case "FORBIDDEN":
      return (err.details as { reason?: string } | undefined)?.reason === ACCOUNT_DISABLED ? t("errors.disabled") : tErrors("forbidden");
    case "NETWORK":
      return tErrors("offline");
    default:
      return tErrors("generic");
  }
};

const DEFAULTS: LoginInput = { identifier: "", password: "", remember: false, installed: false };

export const LoginForm = memo(function LoginForm({ next }: { next: string }) {
  const t = useTranslations("auth");
  const tErrors = useTranslations("errors");
  const router = useRouter();
  const { mutate, error, isPending, isSuccess } = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: DEFAULTS });

  const onSubmit = useCallback(
    (values: LoginInput) =>
      mutate(
        { ...values, installed: isInstalledApp() },
        {
          onSuccess: () => {
            router.replace(next);
            router.refresh();
          },
        },
      ),
    [mutate, next, router],
  );

  const errorText = useMemo(() => (error ? loginErrorText(error, t, tErrors) : null), [error, t, tErrors]);
  // Stays busy after success until the next page has loaded.
  const busy = isPending || isSuccess;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <Stack gap="lg">
        <Title order={1} fz={32} fw={700}>
          {t("signIn.title")}
        </Title>
        {errorText && (
          <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />} role="alert">
            {errorText}
          </Alert>
        )}
        <TextInput
          label={t("signIn.identifier")}
          size="md"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
          error={errors.identifier ? true : undefined}
          {...register("identifier")}
        />
        <PasswordInput
          label={t("signIn.password")}
          size="md"
          autoComplete="current-password"
          error={errors.password ? true : undefined}
          visibilityToggleButtonProps={{ "aria-label": t("signIn.showPassword") }}
          {...register("password")}
        />
        <Checkbox label={t("signIn.remember")} {...register("remember")} />
        <Button type="submit" size="md" fullWidth loading={busy}>
          {t("signIn.submit")}
        </Button>
        <Anchor component={Link} href="/forgot-password" ta="center" fw={500}>
          {t("signIn.forgot")}
        </Anchor>
      </Stack>
    </form>
  );
});
