import Link from "next/link";
import { ShieldAlert, Lock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 via-orange-50 to-yellow-50 dark:from-gray-900 dark:via-red-950 dark:to-gray-900 p-4">
      <div className="max-w-2xl w-full text-center space-y-8">
        {/* Illustration */}
        <div className="relative">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-64 h-64 bg-red-200 dark:bg-red-900/30 rounded-full blur-3xl opacity-50"></div>
          </div>
          
          <div className="relative flex items-center justify-center">
            <div className="relative">
              {/* Lock Circle */}
              <div className="w-48 h-48 bg-white dark:bg-gray-800 rounded-full shadow-2xl flex items-center justify-center border-8 border-red-100 dark:border-red-900/50">
                <Lock className="w-24 h-24 text-red-500 dark:text-red-400" strokeWidth={1.5} />
              </div>
              
              {/* Floating Shield */}
              <div className="absolute -top-4 -right-4 w-20 h-20 bg-orange-500 dark:bg-orange-600 rounded-full shadow-lg flex items-center justify-center animate-bounce">
                <ShieldAlert className="w-10 h-10 text-white" />
              </div>
              
              {/* Decorative Dots */}
              <div className="absolute -bottom-2 -left-2 w-4 h-4 bg-yellow-400 rounded-full"></div>
              <div className="absolute top-8 -left-8 w-3 h-3 bg-red-400 rounded-full"></div>
              <div className="absolute bottom-12 -right-8 w-3 h-3 bg-orange-400 rounded-full"></div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="space-y-4">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white">
            Access Denied
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-400 max-w-md mx-auto">
            You need to be authenticated to access this page. Please log in with
            your credentials to continue.
          </p>
        </div>

        {/* Status Code */}
        <div className="inline-block">
          <div className="px-6 py-3 bg-red-100 dark:bg-red-900/30 rounded-full">
            <span className="text-sm font-mono font-semibold text-red-700 dark:text-red-400">
              ERROR 401 • UNAUTHORIZED
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
          <Link href="/login">
            <Button size="lg" className="gap-2 px-8 group">
              Go to Login
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
          <Link href="/">
            <Button size="lg" variant="outline" className="px-8">
              Back to Home
            </Button>
          </Link>
        </div>

        {/* Additional Info */}
        <div className="pt-8 text-sm text-gray-500 dark:text-gray-500">
          <p>If you believe this is an error, please contact your administrator.</p>
        </div>
      </div>
    </div>
  );
}
