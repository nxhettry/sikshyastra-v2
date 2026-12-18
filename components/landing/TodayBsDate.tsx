"use client";

import { instantToBs, toNepaliDigits } from "@sikshyastra/bs-calendar";
import { useSyncExternalStore } from "react";

// The landing page's own (formal) month spellings, unchanged from v1.
const MONTHS = ["बैशाख", "जेठ", "असार", "श्रावण", "भाद्र", "असोज", "कार्तिक", "मंसिर", "पुष", "माघ", "फागुन", "चैत्र"];

const noopSubscribe = () => () => {};
const getSnapshot = () => {
  const bs = instantToBs(new Date());
  return `${toNepaliDigits(bs.day)} ${MONTHS[bs.month - 1] ?? ""} ${toNepaliDigits(bs.year)}`;
};
const getServerSnapshot = () => "";

export function TodayBsDate() {
  const today = useSyncExternalStore(noopSubscribe, getSnapshot, getServerSnapshot);
  return <span className="font-[family-name:var(--font-anek)]">{today || "आज"}</span>;
}
