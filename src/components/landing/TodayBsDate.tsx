"use client";

import { useSyncExternalStore } from "react";
import { formatBs } from "@/lib/bs-format";

const noopSubscribe = () => () => {};
const getSnapshot = () => formatBs(new Date());
const getServerSnapshot = () => "";

export function TodayBsDate() {
  const today = useSyncExternalStore(noopSubscribe, getSnapshot, getServerSnapshot);
  return <span className="font-[family-name:var(--font-anek)]">{today || "आज"}</span>;
}
