"use client";

import { IconLock } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { memo } from "react";
import { type StatusKey, statusTone } from "@/lib/shared/status";
import classes from "./StatusBadge.module.css";

interface Props {
  status: StatusKey;
  /** Overrides the catalogue label (e.g. a count), keeping the status colour. */
  label?: string;
}

export const StatusBadge = memo(function StatusBadge({ status, label }: Props) {
  const t = useTranslations("status");
  const tone = statusTone(status);
  return (
    <span className={`${classes.badge} ${classes[tone]}`}>
      {tone === "locked" && <IconLock size={12} stroke={2} aria-hidden />}
      {label ?? t(status)}
    </span>
  );
});
