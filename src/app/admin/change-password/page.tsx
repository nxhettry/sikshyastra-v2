"use client";

import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { ChangePasswordForm } from "@/components/shared/ChangePasswordForm";

export default function AdminChangePasswordPage() {
  const router = useRouter();
  const { refetch } = useAuth();

  const handleSuccess = () => {
    refetch();
    router.replace("/admin");
  };

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl font-bold mainText">Change Password</CardTitle>
          <CardDescription>Choose a new password for your account.</CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm onSuccess={handleSuccess} />
        </CardContent>
      </Card>
    </div>
  );
}
