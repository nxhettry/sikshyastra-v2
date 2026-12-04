"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { userFormSchema, type UserFormSchemaType } from "./schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Download, KeyRound, Loader2 } from "lucide-react";
import { useCreateCredentials, useResetPassword, useUpdateUser } from "../hooks/useUser";
import { useDepartments } from "@/hooks/useDepartments";
import { useFeatures } from "@/hooks/useFeatures";
import type { IssuedCredentials } from "../api";
import { toast } from "sonner";
import { downloadBulkResetCredentialsWorkbook } from "@/lib/student-bulk/template";
import { EmailNotConfiguredDialog } from "@/app/admin/_components/password-reset/EmailNotConfiguredDialog";
import { PasswordCooldownDialog } from "@/app/admin/_components/password-reset/PasswordCooldownDialog";

const NO_DEPARTMENT = "__none__";

interface EditUserFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: {
    id?: string;
    _id?: string;
    fullname?: string;
    email?: string;
    phone?: string;
    address?: string;
    role?: UserFormSchemaType["role"];
    departmentId?: string | null;
    username?: string | null;
    isActive?: boolean;
  };
}

const EditUserForm = ({ open, onOpenChange, user }: EditUserFormProps) => {
  const updateUserMutation = useUpdateUser();
  const createCredentialsMutation = useCreateCredentials();
  const resetPasswordMutation = useResetPassword();
  const { has: hasFeature } = useFeatures();
  const { data: departments } = useDepartments({ status: "active" });
  const [revealedCredentials, setRevealedCredentials] = useState<IssuedCredentials | null>(null);
  const [cooldown, setCooldown] = useState<{ action: "create" | "reset"; nextEligibleAt: string } | null>(null);
  const [emailNotConfiguredOpen, setEmailNotConfiguredOpen] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setValue,
    watch,
  } = useForm<Partial<UserFormSchemaType>>({
    defaultValues: {
      fullname: "",
      email: "",
      phone: "",
      address: "",
      role: "teacher",
      departmentId: "",
      isActive: true,
    },
    resolver: zodResolver(userFormSchema.partial()),
  });

  const isActive = watch("isActive");

  useEffect(() => {
    if (user) {
      reset({
        fullname: user.fullname || "",
        email: user.email || "",
        phone: user.phone || "",
        address: user.address || "",
        role: user.role || "teacher",
        departmentId: user.departmentId || "",
        isActive: user.isActive ?? true,
      });
    }
  }, [user, reset]);

  const userId = user?.id || user?._id;

  const runCredentialAction = async (action: "create" | "reset", override: boolean) => {
    if (!userId) return;
    try {
      const mutation = action === "create" ? createCredentialsMutation : resetPasswordMutation;
      const result = await mutation.mutateAsync({ userId, override });
      setCooldown(null);
      setRevealedCredentials(result);
      if (!result.emailConfigured) setEmailNotConfiguredOpen(true);
    } catch (error: any) {
      if (error?.statusCode === 409 && error?.details?.blocked) {
        setCooldown({ action, nextEligibleAt: error.details.nextEligibleAt });
      }
    }
  };

  const handleCreateLogin = () => runCredentialAction("create", false);
  const handleResetPassword = () => runCredentialAction("reset", false);
  const handleConfirmCooldownOverride = () => cooldown && runCredentialAction(cooldown.action, true);

  const handleDownloadCredentials = () => {
    if (!revealedCredentials) return;
    downloadBulkResetCredentialsWorkbook(
      [
        {
          fullname: user.fullname || revealedCredentials.username,
          admissionNumber: null,
          username: revealedCredentials.username,
          password: revealedCredentials.password,
        },
      ],
      `credentials-${revealedCredentials.username}.xlsx`,
    );
  };

  const onSubmit = async (data: Partial<UserFormSchemaType>) => {
    const { password, createCredentials, ...updateData } = data as any;

    if (!userId) {
      toast.error("Unable to update user: missing user ID");
      return;
    }

    await updateUserMutation.mutateAsync(
      {
        userId,
        data: updateData,
      },
      {
        onSuccess: () => {
          reset();
          onOpenChange(false);
        },
      }
    );
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[90vh] overflow-y-auto px-6">
        <SheetHeader className="mb-6">
          <SheetTitle>Edit User</SheetTitle>
          <SheetDescription>
            Update user details
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 pb-6">
          <div className="space-y-2">
            <Label htmlFor="fullname">Full Name *</Label>
            <Input
              id="fullname"
              placeholder="Enter full name"
              disabled={isSubmitting}
              {...register("fullname")}
              className={errors.fullname ? "border-red-500" : ""}
            />
            {errors.fullname && (
              <p className="text-sm text-red-500">{errors.fullname.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="Enter email address"
              disabled={isSubmitting}
              {...register("email")}
              className={errors.email ? "border-red-500" : ""}
            />
            {errors.email && (
              <p className="text-sm text-red-500">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number *</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="Enter phone number"
              disabled={isSubmitting}
              {...register("phone")}
              className={errors.phone ? "border-red-500" : ""}
            />
            {errors.phone && (
              <p className="text-sm text-red-500">{errors.phone.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Address *</Label>
            <Input
              id="address"
              placeholder="Enter address"
              disabled={isSubmitting}
              {...register("address")}
              className={errors.address ? "border-red-500" : ""}
            />
            {errors.address && (
              <p className="text-sm text-red-500">{errors.address.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="role">Role *</Label>
            <Select
              value={watch("role")}
              disabled={isSubmitting}
              onValueChange={(value) =>
                setValue("role", value as UserFormSchemaType["role"])
              }
            >
              <SelectTrigger className={errors.role ? "border-red-500" : ""}>
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="teacher">Teacher</SelectItem>
                <SelectItem value="principal">Principal</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="viceprincipal">Vice Principal</SelectItem>
                <SelectItem value="coordinator">Coordinator</SelectItem>
                <SelectItem value="accountant">Accountant</SelectItem>
                <SelectItem value="librarian">Librarian</SelectItem>
                <SelectItem value="director">Director</SelectItem>
                <SelectItem value="manager">Manager</SelectItem>
                <SelectItem value="student">Student</SelectItem>
                <SelectItem value="parent">Parent</SelectItem>
              </SelectContent>
            </Select>
            {errors.role && (
              <p className="text-sm text-red-500">{errors.role.message}</p>
            )}
          </div>

          {hasFeature("staff_departments") && (
            <div className="space-y-2">
              <Label htmlFor="departmentId">Department</Label>
              <Select
                value={watch("departmentId") || NO_DEPARTMENT}
                disabled={isSubmitting}
                onValueChange={(value) =>
                  setValue("departmentId", value === NO_DEPARTMENT ? "" : value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="No department" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_DEPARTMENT}>No department</SelectItem>
                  {departments?.map((department) => (
                    <SelectItem key={department.id} value={department.id}>
                      {department.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2 p-4 rounded-lg border">
            <Label>Login Credentials</Label>
            {user.username ? (
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-gray-600">
                  Username: <span className="font-medium">{user.username}</span>
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  disabled={resetPasswordMutation.isPending}
                  onClick={handleResetPassword}
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  {resetPasswordMutation.isPending ? "Resetting..." : "Reset Password"}
                </Button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-gray-500">No login has been created yet.</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  disabled={createCredentialsMutation.isPending}
                  onClick={handleCreateLogin}
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  {createCredentialsMutation.isPending ? "Creating..." : "Create Login"}
                </Button>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between p-4 rounded-lg border">
            <div>
              <Label htmlFor="isActive">Active Status</Label>
              <p className="text-xs text-gray-500">
                Enable or disable user account
              </p>
            </div>
            <Switch
              id="isActive"
              checked={isActive}
              disabled={isSubmitting}
              onCheckedChange={(checked) => setValue("isActive", checked)}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Updating...
                </>
              ) : (
                "Update User"
              )}
            </Button>
          </div>
        </form>
      </SheetContent>

      <Dialog
        open={!!revealedCredentials}
        onOpenChange={(open) => !open && setRevealedCredentials(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Login credentials</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-600">
            Copy these now — the password will not be shown again.
          </p>
          <div className="space-y-2 rounded-md border p-3 font-mono text-sm">
            <div>Username: {revealedCredentials?.username}</div>
            <div>Password: {revealedCredentials?.password}</div>
          </div>
          <p className="text-xs text-gray-500">
            {revealedCredentials?.emailSent
              ? "Also emailed to the user's address on file."
              : "Not emailed — no address on file or the send failed. Share these manually."}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1 gap-2"
              onClick={handleDownloadCredentials}
            >
              <Download className="h-4 w-4" />
              Download
            </Button>
            <Button onClick={() => setRevealedCredentials(null)} className="flex-1">
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <PasswordCooldownDialog
        open={!!cooldown}
        onOpenChange={(open) => !open && setCooldown(null)}
        entries={
          cooldown ? [{ label: user.fullname || user.username || "This user", nextEligibleAt: cooldown.nextEligibleAt }] : []
        }
        isPending={createCredentialsMutation.isPending || resetPasswordMutation.isPending}
        onConfirm={handleConfirmCooldownOverride}
      />

      <EmailNotConfiguredDialog
        open={emailNotConfiguredOpen}
        onOpenChange={setEmailNotConfiguredOpen}
        onDownload={() => {
          handleDownloadCredentials();
          setEmailNotConfiguredOpen(false);
        }}
      />
    </Sheet>
  );
};

export default EditUserForm;
