"use client";

import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ApiClientError } from "@/lib/api/client";
import { useChangePassword } from "@/hooks/useChangePassword";
import {
  changePasswordSchema,
  ChangePasswordSchemaType,
} from "@/lib/validation/changePasswordSchema";
import { PasswordInput } from "./PasswordInput";

interface ChangePasswordFormProps {
  onSuccess?: () => void;
  submitLabel?: string;
}

export function ChangePasswordForm({
  onSuccess,
  submitLabel = "Update Password",
}: ChangePasswordFormProps) {
  const { mutateAsync, isPending } = useChangePassword();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ChangePasswordSchemaType>({
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
    mode: "onSubmit",
    resolver: zodResolver(changePasswordSchema),
  });

  const onSubmit = async (data: ChangePasswordSchemaType) => {
    try {
      await mutateAsync({ currentPassword: data.currentPassword, newPassword: data.newPassword });
      toast.success("Password changed successfully");
      onSuccess?.();
    } catch (error) {
      if (error instanceof ApiClientError && error.statusCode === 401) {
        setError("currentPassword", { message: "Current password is incorrect" });
        return;
      }
      const message = error instanceof ApiClientError ? error.message : "Something went wrong";
      toast.error(message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <PasswordInput
        id="currentPassword"
        label="Current Password"
        disabled={isPending}
        error={errors.currentPassword?.message}
        registration={register("currentPassword")}
      />

      <PasswordInput
        id="newPassword"
        label="New Password"
        disabled={isPending}
        error={errors.newPassword?.message}
        registration={register("newPassword")}
      />

      <PasswordInput
        id="confirmPassword"
        label="Confirm New Password"
        disabled={isPending}
        error={errors.confirmPassword?.message}
        registration={register("confirmPassword")}
      />

      <Button type="submit" disabled={isPending} className="w-full h-12 rounded-xl mainBg">
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
            Updating...
          </>
        ) : (
          submitLabel
        )}
      </Button>
    </form>
  );
}
