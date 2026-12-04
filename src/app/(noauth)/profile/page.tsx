import { Suspense } from "react";
import { ProfileContent } from "./_components/ProfileContent";
import { ProfileHeaderSkeleton } from "./_components/ProfileSkeleton";
import { ProfilePageNav } from "./_components/ProfilePageNav";

export default function ProfilePage() {
  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 font-sans pb-28">
      <Suspense fallback={<ProfileHeaderSkeleton />}>
        <ProfileContent />
      </Suspense>
      <ProfilePageNav />
    </div>
  );
}
