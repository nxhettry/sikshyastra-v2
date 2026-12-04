"use client";

import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ApiClientError } from "@/lib/api/client";
import { useForgetPassword } from "@/hooks/useForgetPassword";
import {
  forgetPasswordSchema,
  ForgetPasswordSchemaType,
} from "@/lib/validation/forgetPasswordSchema";
import { PasswordInput } from "./PasswordInput";

interface ForgetPasswordFormProps {
  onSuccess?: () => void;
  submitLabel?: string;
}

export function ForgetPasswordForm({
  onSuccess,
  submitLabel = "Reset Password",
}: ForgetPasswordFormProps) {
  const { mutateAsync, isPending } = useForgetPassword();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgetPasswordSchemaType>({
    defaultValues: { newPassword: "", confirmPassword: "" },
    mode: "onSubmit",
    resolver: zodResolver(forgetPasswordSchema),
  });

  const onSubmit = async (data: ForgetPasswordSchemaType) => {
    try {
      await mutateAsync({ newPassword: data.newPassword });
      toast.success("Password reset successfully");
      onSuccess?.();
    } catch (error) {
      const message = error instanceof ApiClientError ? error.message : "Something went wrong";
      toast.error(message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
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
            Resetting...
          </>
        ) : (
          submitLabel
        )}
      </Button>
    </form>
  );
}
