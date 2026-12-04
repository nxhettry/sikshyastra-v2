"use client";

import { ApiClientError } from "@/lib/api/client";
import { isMaintenanceError } from "@/lib/maintenance";
import { useState } from "react";
import { Eye, EyeOff, Loader2, BarChart3, ShieldCheck, Users } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useForm } from "react-hook-form";
import { loginSchema, LoginSchemaType } from "./schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authApi } from "../api";
import { useQueryClient } from "@tanstack/react-query";
import { canAccessSurface, hasDualAppAccess } from "@/lib/rbac/config";
import { useIsDesktopViewport } from "@/hooks/useIsDesktopViewport";
import { clearMobileViewOverride } from "@/lib/mobileView";

const highlights = [
  {
    icon: Users,
    title: "One system, every stakeholder",
    description: "Staff, students and guardians each get a view built for them.",
  },
  {
    icon: BarChart3,
    title: "Live academic & operational data",
    description: "Attendance, logbooks, exams and fees, always up to date.",
  },
  {
    icon: ShieldCheck,
    title: "Role-based access control",
    description: "Every section is gated by permission, down to the page level.",
  },
];

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  const isDesktopViewport = useIsDesktopViewport();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<LoginSchemaType>({
    defaultValues: {
      schoolSlug: "",
      username: "",
      password: "",
    },

    mode: "onSubmit",
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginSchemaType) => {
    try {
      const user = await authApi.login(data.schoolSlug, data.username, data.password);

      await queryClient.invalidateQueries();

      toast.success("Login successful!", {
        description: "Redirecting to dashboard...",
      });

      reset();
      clearMobileViewOverride();

      const canUseMobile = canAccessSurface(user.role, "mobile", user.appAccess);
      // Dual-access roles (principal/viceprincipal/coordinator) default to the
      // admin dashboard on a desktop-sized screen and only land on the mobile
      // PWA on an actual small screen; a "View mobile app" button on the
      // dashboard lets them opt back in. Mobile-only roles always land on "/",
      // and the middleware refines web-only roles to their first allowed
      // admin section.
      const preferAdmin =
        !canUseMobile || (hasDualAppAccess(user.role, user.appAccess) && isDesktopViewport);
      router.push(preferAdmin ? "/admin" : "/");
    } catch (error) {
      if (error instanceof ApiClientError && isMaintenanceError(error.details)) {
        window.location.replace("/maintenance?school=" + encodeURIComponent(data.schoolSlug));
        return;
      }
      toast.error("Login failed", {
        description: "Invalid username or password. Please try again.",
      });
      console.error("Login error:", error);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full flex bg-white">
      {/* Left panel — brand & value proposition. Hidden below lg; this is what
          makes the page read as enterprise software instead of a mobile app shell. */}
      <div className="hidden lg:flex lg:w-[45%] xl:w-1/2 relative flex-col justify-between mainBg text-white px-12 py-12 overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, white 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />

        <div className="relative flex items-center gap-3">
          <div className="relative h-11 w-11 rounded-xl bg-white/10 flex items-center justify-center overflow-hidden">
            <Image src="/logo.png" alt="Sikshyastra" fill className="object-contain p-1.5" />
          </div>
          <span className="text-lg font-semibold tracking-tight">Sikshyastra</span>
        </div>

        <div className="relative space-y-10 max-w-md">
          <div className="space-y-3">
            <h1 className="text-3xl xl:text-4xl font-bold leading-tight">
              The complete school management system.
            </h1>
            <p className="text-blue-100/90 text-base leading-relaxed">
              Attendance, academics, fees, transport and communication — one
              platform for your entire institution.
            </p>
          </div>

          <div className="space-y-6">
            {highlights.map(({ icon: Icon, title, description }) => (
              <div key={title} className="flex items-start gap-4">
                <div className="mt-0.5 h-9 w-9 shrink-0 rounded-lg bg-white/10 flex items-center justify-center">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="font-medium">{title}</p>
                  <p className="text-sm text-blue-100/80 mt-0.5">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-blue-100/70">
          © {new Date().getFullYear()} Sikshyastra. All rights reserved.
        </p>
      </div>

      {/* Right panel — login form. Full width on mobile, fixed column on desktop. */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 sm:px-10 py-10 overflow-y-auto max-h-[100dvh]">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex flex-col items-center text-center lg:items-start lg:text-left">
            <div className="relative w-20 h-20 lg:hidden mb-4">
              <Image src="/logo.png" alt="Sikshyastra" fill className="object-contain" />
            </div>
            <h2 className="text-2xl font-bold mainText">Welcome back</h2>
            <p className="text-gray-500 text-sm mt-1">
              Sign in with your school credentials to continue
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="schoolSlug" className="text-gray-700 font-medium">
                School Code
              </Label>
              <Input
                id="schoolSlug"
                type="text"
                placeholder="Enter your school code"
                disabled={isSubmitting}
                {...register("schoolSlug")}
                className={`h-12 rounded-lg border-gray-200 bg-white text-base focus-visible:ring-1 focus-visible:ring-gray-400 ${
                  errors.schoolSlug
                    ? "border-red-500 focus-visible:ring-red-500"
                    : ""
                }`}
              />
              {errors.schoolSlug && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.schoolSlug.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="username" className="text-gray-700 font-medium">
                Username
              </Label>
              <Input
                id="username"
                type="text"
                placeholder="Enter your username"
                disabled={isSubmitting}
                {...register("username")}
                className={`h-12 rounded-lg border-gray-200 bg-white text-base focus-visible:ring-1 focus-visible:ring-gray-400 ${
                  errors.username
                    ? "border-red-500 focus-visible:ring-red-500"
                    : ""
                }`}
              />
              {errors.username && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.username.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-gray-700 font-medium">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  disabled={isSubmitting}
                  {...register("password")}
                  className={`h-12 rounded-lg border-gray-200 bg-white text-base pr-10 focus-visible:ring-1 focus-visible:ring-gray-400 ${
                    errors.password
                      ? "border-red-500 focus-visible:ring-red-500"
                      : ""
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isSubmitting}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 disabled:opacity-50"
                >
                  {showPassword ? (
                    <Eye className="h-5 w-5" />
                  ) : (
                    <EyeOff className="h-5 w-5" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                className="text-sm font-medium mainText hover:underline disabled:opacity-50"
                disabled={isSubmitting}
                onClick={() => router.push("/forgot-password")}
              >
                Forgot Password?
              </button>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 rounded-lg bg-black text-white text-base font-medium mainBg shadow-sm mt-2 disabled:opacity-70 disabled:cursor-not-allowed transition-opacity"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin mr-2" />
                  Logging in...
                </>
              ) : (
                "Login"
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
