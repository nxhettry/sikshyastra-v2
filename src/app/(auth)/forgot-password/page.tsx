"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { authApi } from "../api";
import { forgotPasswordSchema, ForgotPasswordSchemaType } from "./schema";

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordSchemaType>({
    defaultValues: { schoolSlug: "", identifier: "" },
    mode: "onSubmit",
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data: ForgotPasswordSchemaType) => {
    try {
      await authApi.forgotPassword(data.schoolSlug, data.identifier);
      setSubmitted(true);
    } catch {
      // The backend responds with the same generic message on every
      // outcome (see auth.controller.ts), so a thrown error here means the
      // request itself failed, not that the account wasn't found.
      toast.error("Something went wrong", {
        description: "Please try again in a moment.",
      });
    }
  };

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center bg-white px-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl font-bold mainText">Forgot password</CardTitle>
          <CardDescription>
            Enter your school code and username or email — we'll send a reset link if we find a match.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {submitted ? (
            <div className="flex flex-col items-center text-center gap-3 py-6">
              <MailCheck className="h-10 w-10 text-gray-400" />
              <p className="text-sm text-gray-600">
                If that account exists, a password reset email is on its way. The link expires in 30 minutes.
              </p>
              <Link href="/login" className="text-sm font-medium mainText hover:underline mt-2">
                Back to login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="schoolSlug">School Code</Label>
                <Input
                  id="schoolSlug"
                  placeholder="Enter your school code"
                  disabled={isSubmitting}
                  {...register("schoolSlug")}
                />
                {errors.schoolSlug && (
                  <p className="text-sm text-red-500 mt-1">{errors.schoolSlug.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="identifier">Username or Email</Label>
                <Input
                  id="identifier"
                  placeholder="Enter your username or email"
                  disabled={isSubmitting}
                  {...register("identifier")}
                />
                {errors.identifier && (
                  <p className="text-sm text-red-500 mt-1">{errors.identifier.message}</p>
                )}
              </div>

              <Button type="submit" disabled={isSubmitting} className="w-full h-11 mainBg">
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Sending...
                  </>
                ) : (
                  "Send reset link"
                )}
              </Button>

              <Link
                href="/login"
                className="flex items-center justify-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to login
              </Link>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
