import { Card, CardContent } from "@/components/ui/card";

export function ProfileInfoSkeleton() {
  return (
    <Card className="rounded-2xl border-gray-200 dark:border-gray-800 shadow-sm dark:bg-gray-900">
      <CardContent className="p-6 space-y-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex items-center gap-4 pb-4 border-b border-gray-200 dark:border-gray-800 last:border-0">
            <div className="flex-shrink-0">
              <div className="h-5 w-5 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
            </div>
            <div className="flex-1 space-y-2">
              <div className="h-4 w-20 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
              <div className="h-5 w-32 bg-gray-300 dark:bg-gray-600 rounded animate-pulse" />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function ProfileHeaderSkeleton() {
  return (
    <header className="px-6 pt-12 pb-6">
      <div className="flex items-center justify-between mb-6">
        <div className="h-12 w-12 rounded-xl bg-gray-200 dark:bg-gray-700 animate-pulse" />
        <div className="h-6 w-20 bg-gray-300 dark:bg-gray-600 rounded animate-pulse" />
        <div className="h-12 w-12 rounded-xl bg-gray-200 dark:bg-gray-700 animate-pulse" />
      </div>

      <div className="flex flex-col items-center">
        <div className="relative">
          <div className="h-24 w-24 rounded-full bg-gray-200 dark:bg-gray-700 animate-pulse" />
          <div className="absolute bottom-0 right-0 h-6 w-6 bg-gray-300 dark:bg-gray-600 rounded-full" />
        </div>
        <div className="h-7 w-40 bg-gray-300 dark:bg-gray-600 rounded mt-4 animate-pulse" />
        <div className="h-5 w-24 bg-gray-200 dark:bg-gray-700 rounded mt-2 animate-pulse" />
        <div className="h-6 w-20 bg-gray-200 dark:bg-gray-700 rounded-full mt-3 animate-pulse" />
      </div>
    </header>
  );
}
