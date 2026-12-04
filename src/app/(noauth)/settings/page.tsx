import { redirect } from "next/navigation";

// Settings now live on the Account (profile) screen.
export default function SettingsPage() {
  redirect("/profile");
}
