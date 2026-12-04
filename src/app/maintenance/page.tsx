"use client";
import { useEffect, useState } from "react";
import { Wrench } from "lucide-react";
import { readSchoolStatus } from "@/lib/maintenance";
export default function MaintenancePage() {
  const [state, setState] = useState("checking");
  async function check(returnWhenReady = false) {
    setState("checking");
    try {
      const slug = new URLSearchParams(window.location.search).get("school") || undefined;
      const status = await readSchoolStatus(slug);
      if (status === "unauthenticated") { window.location.replace("/login"); return; }
      if (status === "available" && returnWhenReady) { window.location.replace(slug ? "/login" : "/"); return; }
      setState(status);
    } catch { setState("unavailable"); }
  }
  useEffect(() => { void check(); }, []);
  async function login() {
    try {
      const result = await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
      if (!result.ok) throw new Error();
      window.location.replace("/login");
    } catch { setState("unavailable"); }
  }
  return <main className="min-h-[100dvh] flex items-center justify-center bg-slate-50 p-6">
    <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm" role="status">
      <Wrench className="mx-auto mb-5 h-12 w-12 text-amber-600" aria-hidden="true" />
      <h1 className="text-2xl font-semibold text-slate-900">{state === "maintenance" ? "The system is under maintenance" : state === "available" ? "The system is available" : state === "checking" ? "Checking system status…" : "The system is currently unavailable"}</h1>
      <p className="mt-3 text-slate-600">{state === "maintenance" ? "Please try again later." : state === "available" ? "You can continue using your school system." : "Please wait or check your connection and try again."}</p>
      <button disabled={state === "checking"} className="mt-6 w-full rounded-lg bg-blue-900 px-4 py-3 text-white disabled:opacity-50" onClick={() => void check(true)}>{state === "available" ? "Continue" : "Check again"}</button>
      <button className="mt-4 text-sm text-slate-600 underline" onClick={() => void login()}>Back to login</button>
    </div>
  </main>;
}
