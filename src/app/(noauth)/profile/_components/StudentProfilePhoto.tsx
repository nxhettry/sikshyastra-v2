"use client";

import { toast } from "sonner";
import { AvatarUpload } from "@/components/ui/avatar-upload";
import { Button } from "@/components/ui/button";
import { useStudentProfile, useUpdateStudentPhoto } from "@/hooks/useStudentProfile";

export function StudentProfilePhoto({ schoolSlug }: { schoolSlug: string }) {
  const { data: profile, isPending, isError, refetch } = useStudentProfile();
  const { mutateAsync, isPending: isSaving } = useUpdateStudentPhoto();

  if (isPending) return <div className="size-24 animate-pulse rounded-full bg-gray-200 dark:bg-gray-800" />;
  if (isError) {
    return (
      <div className="text-center text-sm">
        <p>Could not load your photo.</p>
        <Button variant="outline" size="sm" onClick={() => void refetch()}>Try again</Button>
      </div>
    );
  }
  if (!profile.studentProfileId) {
    return <p className="text-sm text-gray-500">Contact your school to set up your student profile before adding a photo.</p>;
  }

  return (
    <div className="space-y-2">
      <AvatarUpload
        value={profile.photoUrl ?? undefined}
        folder={schoolSlug}
        disabled={isSaving}
        fallbackLabel="Tap photo to change"
        onChange={async (photoUrl) => {
          await mutateAsync(photoUrl);
          toast.success(photoUrl ? "Profile photo saved" : "Profile photo removed");
        }}
      />
      {isSaving && <p role="status" className="text-sm text-gray-500">Saving photo…</p>}
    </div>
  );
}
