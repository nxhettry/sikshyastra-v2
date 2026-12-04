"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ChangePasswordForm } from "@/components/shared/ChangePasswordForm";
import { useAuth } from "@/hooks/useAuth";

export default function ChangePasswordPage() {
  const router = useRouter();
  const { refetch } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 font-sans pb-24">
      <header className="px-6 pt-12 pb-6">
        <div className="flex items-center justify-between mb-6">
          <Link href="/profile">
            <Button
              size="icon"
              variant="outline"
              className="h-12 w-12 rounded-xl border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <ArrowLeft className="h-5 w-5 text-gray-700 dark:text-gray-300" />
            </Button>
          </Link>
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">
            Change Password
          </h1>
          <div className="w-12"></div>
        </div>
      </header>

      <main className="px-6">
        <Card className="rounded-2xl border-gray-200 dark:border-gray-800 shadow-sm dark:bg-gray-900">
          <CardContent className="p-4">
            <ChangePasswordForm
              onSuccess={() => {
                refetch();
                router.push("/profile");
              }}
            />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
