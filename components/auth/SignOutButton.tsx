"use client";

import { Button } from "@mantine/core";
import { IconLogout } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { memo, useCallback } from "react";
import { useLogout } from "@/lib/client/hooks/use-auth";
import { LOGIN_PATH } from "@/lib/shared/auth";

export const SignOutButton = memo(function SignOutButton() {
  const t = useTranslations("auth");
  const router = useRouter();
  const { mutate, isPending } = useLogout();

  const onClick = useCallback(
    () =>
      mutate(undefined, {
        onSettled: () => {
          router.replace(LOGIN_PATH);
          router.refresh();
        },
      }),
    [mutate, router],
  );

  return (
    <Button variant="default" leftSection={<IconLogout size={16} />} loading={isPending} onClick={onClick}>
      {t("signOut")}
    </Button>
  );
});
