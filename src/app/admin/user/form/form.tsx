"use client";

import { useCallback, useState } from "react";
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
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Eye, EyeOff, UserCheck } from "lucide-react";
import { useCreateUser } from "../hooks/useUser";
import { useDepartments } from "@/hooks/useDepartments";
import { useFeatures } from "@/hooks/useFeatures";

const NO_DEPARTMENT = "__none__";

interface UserFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const USER_FORM_DEFAULT_VALUES: UserFormSchemaType = {
  fullname: "",
  email: "",
  phone: "",
  password: "",
  address: "",
  role: "teacher",
  departmentId: "",
  isActive: true,
  createCredentials: true,
};

const PASSWORD_LOWERCASE = "abcdefghijkmnopqrstuvwxyz";
const PASSWORD_UPPERCASE = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const PASSWORD_NUMBERS = "23456789";
const PASSWORD_SYMBOLS = "!@#$%&*()-_=+";
const PASSWORD_ALL_CHARACTERS = `${PASSWORD_LOWERCASE}${PASSWORD_UPPERCASE}${PASSWORD_NUMBERS}${PASSWORD_SYMBOLS}`;

const getSecureRandomInt = (max: number) => {
  const cryptoObj = globalThis.crypto;

  if (cryptoObj?.getRandomValues) {
    const randomValues = new Uint32Array(1);
    cryptoObj.getRandomValues(randomValues);
    return randomValues[0] % max;
  }

  return Math.floor(Math.random() * max);
};

const generateStrongPassword = (length = 14) => {
  const requiredCharacters = [
    PASSWORD_LOWERCASE[getSecureRandomInt(PASSWORD_LOWERCASE.length)],
    PASSWORD_UPPERCASE[getSecureRandomInt(PASSWORD_UPPERCASE.length)],
    PASSWORD_NUMBERS[getSecureRandomInt(PASSWORD_NUMBERS.length)],
    PASSWORD_SYMBOLS[getSecureRandomInt(PASSWORD_SYMBOLS.length)],
  ];

  const passwordCharacters = [...requiredCharacters];

  for (let index = passwordCharacters.length; index < length; index += 1) {
    passwordCharacters.push(
      PASSWORD_ALL_CHARACTERS[
        getSecureRandomInt(PASSWORD_ALL_CHARACTERS.length)
      ],
    );
  }

  for (let index = passwordCharacters.length - 1; index > 0; index -= 1) {
    const swapIndex = getSecureRandomInt(index + 1);
    [passwordCharacters[index], passwordCharacters[swapIndex]] = [
      passwordCharacters[swapIndex],
      passwordCharacters[index],
    ];
  }

  return passwordCharacters.join("");
};

const UserForm = ({ open, onOpenChange }: UserFormProps) => {
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");

  const createUserMutation = useCreateUser();

  const form = useForm<UserFormSchemaType>({
    defaultValues: USER_FORM_DEFAULT_VALUES,
    resolver: zodResolver(userFormSchema),
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    getValues,
    reset,
    setValue,
    watch,
  } = form;

  const isActive = watch("isActive");
  const createCredentials = watch("createCredentials");
  const { has: hasFeature } = useFeatures();
  const { data: departments } = useDepartments({ status: "active" });

  const resetTransientState = useCallback(() => {
    setConfirmPassword("");
    setConfirmPasswordError("");
    setShowPassword(false);
  }, []);

  const handleGeneratePassword = useCallback(() => {
    const generatedPassword = generateStrongPassword();

    setValue("password", generatedPassword, {
      shouldDirty: true,
      shouldValidate: true,
    });
    setConfirmPassword(generatedPassword);
    setConfirmPasswordError("");
  }, [setValue]);

  const handlePasswordChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (confirmPasswordError && confirmPassword === event.target.value) {
        setConfirmPasswordError("");
      }
    },
    [confirmPassword, confirmPasswordError],
  );

  const handleConfirmPasswordChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const value = event.target.value;
      const passwordValue = getValues("password");

      setConfirmPassword(value);

      if (confirmPasswordError && value === passwordValue) {
        setConfirmPasswordError("");
      }
    },
    [confirmPasswordError, getValues],
  );

  const handleTogglePasswordVisibility = useCallback(() => {
    setShowPassword((previous) => !previous);
  }, []);

  const handleRoleChange = useCallback(
    (value: string) => {
      setValue("role", value as UserFormSchemaType["role"]);
    },
    [setValue],
  );

  const handleActiveChange = useCallback(
    (checked: boolean) => {
      setValue("isActive", checked);
    },
    [setValue],
  );

  const handleCreateCredentialsChange = useCallback(
    (checked: boolean) => {
      setValue("createCredentials", checked);
      if (!checked) {
        setValue("password", "");
        setConfirmPassword("");
        setConfirmPasswordError("");
      }
    },
    [setValue],
  );

  const handleDepartmentChange = useCallback(
    (value: string) => {
      setValue("departmentId", value === NO_DEPARTMENT ? "" : value);
    },
    [setValue],
  );

  const onSubmit = useCallback(
    async (data: UserFormSchemaType) => {
      if (data.createCredentials && data.password !== confirmPassword) {
        setConfirmPasswordError("Confirm password must match password");
        return;
      }

      await createUserMutation.mutateAsync(data, {
        onSuccess: () => {
          reset();
          resetTransientState();
          onOpenChange(false);
        },
      });
    },
    [
      confirmPassword,
      createUserMutation,
      onOpenChange,
      reset,
      resetTransientState,
    ],
  );

  const handleClose = useCallback(() => {
    reset();
    resetTransientState();
    onOpenChange(false);
  }, [onOpenChange, reset, resetTransientState]);

  const handleSheetOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        handleClose();
      }
    },
    [handleClose],
  );

  return (
    <Sheet open={open} onOpenChange={handleSheetOpenChange}>
      <SheetContent
        side="right"
        className="w-[500px] max-w-[90vw] h-full overflow-y-auto px-6"
      >
        <SheetHeader className="pb-6 border-b">
          <SheetTitle className="text-xl flex items-center gap-2">
            <UserCheck className="h-5 w-5" />
            Add New User
          </SheetTitle>
          <SheetDescription>Create a new user account</SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fullname">Full Name *</Label>
            <Input
              id="fullname"
              placeholder="Enter full name"
              disabled={isSubmitting}
              {...register("fullname")}
            />
            {errors.fullname && (
              <p className="text-red-500 text-sm">{errors.fullname.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="Enter email"
              disabled={isSubmitting}
              {...register("email")}
            />
            {errors.email && (
              <p className="text-red-500 text-sm">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Phone *</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="Enter phone number"
              disabled={isSubmitting}
              {...register("phone")}
            />
            {errors.phone && (
              <p className="text-red-500 text-sm">{errors.phone.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="role">Role *</Label>
            <Select
              defaultValue="teacher"
              disabled={isSubmitting}
              onValueChange={handleRoleChange}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="principal">Principal</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="teacher">Teacher</SelectItem>
                <SelectItem value="coordinator">Coordinator</SelectItem>
                <SelectItem value="viceprincipal">Vice Principal</SelectItem>
                <SelectItem value="accountant">Accountant</SelectItem>
                <SelectItem value="librarian">Librarian</SelectItem>
                <SelectItem value="director">Director</SelectItem>
                <SelectItem value="manager">Manager</SelectItem>
                <SelectItem value="student">Student</SelectItem>
                <SelectItem value="parent">Parent</SelectItem>
              </SelectContent>
            </Select>
            {errors.role && (
              <p className="text-red-500 text-sm">{errors.role.message}</p>
            )}
          </div>

          {hasFeature("staff_departments") && (
            <div className="space-y-2">
              <Label htmlFor="departmentId">Department</Label>
              <Select
                defaultValue={NO_DEPARTMENT}
                disabled={isSubmitting}
                onValueChange={handleDepartmentChange}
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

          <div className="flex items-center gap-2 p-3 bg-gray-50 border border-gray-200 rounded-lg">
            <Checkbox
              id="createCredentials"
              checked={createCredentials}
              disabled={isSubmitting}
              onCheckedChange={(checked) =>
                handleCreateCredentialsChange(checked === true)
              }
            />
            <Label htmlFor="createCredentials" className="cursor-pointer font-normal">
              Create login credentials now
            </Label>
          </div>

          {createCredentials && (
          <>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password *</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={handleGeneratePassword}
                disabled={isSubmitting}
              >
                Auto Generate
              </Button>
            </div>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter password"
                disabled={isSubmitting}
                {...register("password", {
                  onChange: handlePasswordChange,
                })}
                className="pr-10"
              />
              <button
                type="button"
                onClick={handleTogglePasswordVisibility}
                disabled={isSubmitting}
                className="absolute right-3 top-1/2 -translate-y-1/2"
              >
                {showPassword ? (
                  <Eye className="h-4 w-4" />
                ) : (
                  <EyeOff className="h-4 w-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="text-red-500 text-sm">{errors.password.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm Password *</Label>
            <Input
              id="confirmPassword"
              type={showPassword ? "text" : "password"}
              placeholder="Confirm password"
              disabled={isSubmitting}
              value={confirmPassword}
              onChange={handleConfirmPasswordChange}
            />
            {confirmPasswordError && (
              <p className="text-red-500 text-sm">{confirmPasswordError}</p>
            )}
          </div>
          </>
          )}

          <div className="space-y-2">
            <Label htmlFor="address">Address *</Label>
            <Textarea
              id="address"
              placeholder="Enter address"
              disabled={isSubmitting}
              {...register("address")}
            />
            {errors.address && (
              <p className="text-red-500 text-sm">{errors.address.message}</p>
            )}
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-lg">
            <div className="flex items-center gap-2">
              <span className="font-medium">Account Status</span>
            </div>
            <Switch
              checked={isActive}
              disabled={isSubmitting}
              onCheckedChange={handleActiveChange}
            />
          </div>

          <div className="flex gap-3 pt-6">
            <Button type="submit" className="flex-1" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Creating...
                </>
              ) : (
                "Create User"
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={handleClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
};

export default UserForm;
