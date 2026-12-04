"use client";

import { useCallback, useMemo, useState, type ComponentType } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Globe2, MapPin, Phone, Receipt, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { accountingApi, SchoolProfileInput } from "@/service/accounting/api";
import { schoolProfileSchema } from "@/service/accounting/schema";
import { ApiClientError } from "@/lib/api/client";
import { DEFAULT_CALENDAR_SYSTEM } from "@/lib/calendar";
import { IdentitySection } from "./IdentitySection";
import { ContactSection } from "./ContactSection";
import { AddressSection } from "./AddressSection";
import { LocalizationSection } from "./LocalizationSection";
import { ReceiptSection } from "./ReceiptSection";
import type { ProfileFieldKey, ProfileFieldValue, ProfileLocks, SectionProps } from "./types";

type SectionId = "identity" | "contact" | "address" | "localization" | "receipt";

interface SectionConfig {
  id: SectionId;
  label: string;
  description: string;
  icon: LucideIcon;
  fields: ProfileFieldKey[];
  Component: ComponentType<SectionProps & { locks: ProfileLocks }>;
}

const SECTIONS: SectionConfig[] = [
  {
    id: "identity",
    label: "Identity",
    description: "Logo, name and how the school presents itself on printed documents.",
    icon: Building2,
    fields: ["logoUrl", "schoolNamePrefix", "schoolName", "shortName", "establishedYear", "motto"],
    Component: IdentitySection,
  },
  {
    id: "contact",
    label: "Contact & Legal",
    description: "Phone, email, website and registration details.",
    icon: Phone,
    fields: ["phone", "secondaryPhone", "email", "supportEmail", "website", "pan", "registrationNo"],
    Component: ContactSection,
  },
  {
    id: "address",
    label: "Address",
    description: "Where the school is located.",
    icon: MapPin,
    fields: ["address", "city", "state", "zipCode", "country"],
    Component: AddressSection,
  },
  {
    id: "localization",
    label: "Localization",
    description: "Calendar system, timezone, currency, date format and language.",
    icon: Globe2,
    fields: ["calendarSystem", "timezone", "currency", "dateFormat", "language"],
    Component: LocalizationSection,
  },
  {
    id: "receipt",
    label: "Receipts",
    description: "Numbering prefix and footer text printed on fee receipts.",
    icon: Receipt,
    fields: ["receiptPrefix", "receiptFooter"],
    Component: ReceiptSection,
  },
];

const parseFieldErrors = (details: unknown): Record<string, string> => {
  if (!Array.isArray(details)) return {};
  const out: Record<string, string> = {};
  for (const item of details as Array<{ field?: string; message?: string }>) {
    if (item?.field && item?.message) out[item.field] = item.message;
  }
  return out;
};

const sectionForField = (field: string) =>
  SECTIONS.find((s) => (s.fields as string[]).includes(field))?.id;

export function SchoolProfileForm() {
  const queryClient = useQueryClient();
  const profileQuery = useQuery({
    queryKey: ["accounting", "school-profile"],
    queryFn: () => accountingApi.getSchoolProfile(),
  });
  const data = profileQuery.data as SchoolProfileInput | undefined;

  const [draft, setDraft] = useState<Partial<SchoolProfileInput>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [activeSection, setActiveSection] = useState<SectionId>("identity");
  const hasEdited = Object.keys(draft).length > 0;

  const locks = useMemo<ProfileLocks>(
    () => ({
      schoolName: !!data?.isSchoolNameSetup,
      pan: !!data?.isPanNumberSetup,
      registration: !!data?.isRegistrationSetup,
    }),
    [data]
  );

  const form: SchoolProfileInput = useMemo(
    () => ({
      schoolName: draft.schoolName ?? data?.schoolName ?? "",
      schoolNamePrefix: draft.schoolNamePrefix ?? data?.schoolNamePrefix ?? "",
      address: draft.address ?? data?.address ?? "",
      phone: draft.phone ?? data?.phone ?? "",
      email: draft.email ?? data?.email ?? "",
      pan: draft.pan ?? data?.pan ?? "",
      registrationNo: draft.registrationNo ?? data?.registrationNo ?? "",
      logoUrl: draft.logoUrl ?? data?.logoUrl ?? "",
      receiptPrefix: draft.receiptPrefix ?? data?.receiptPrefix ?? "RCT",
      receiptFooter: draft.receiptFooter ?? data?.receiptFooter ?? "",
      shortName: draft.shortName ?? (data?.shortName as string) ?? "",
      establishedYear: (draft.establishedYear as number) ?? (data?.establishedYear as number) ?? undefined,
      motto: draft.motto ?? (data?.motto as string) ?? "",
      website: draft.website ?? (data?.website as string) ?? "",
      secondaryPhone: draft.secondaryPhone ?? (data?.secondaryPhone as string) ?? "",
      supportEmail: draft.supportEmail ?? (data?.supportEmail as string) ?? "",
      timezone: draft.timezone ?? (data?.timezone as string) ?? "Asia/Kathmandu",
      currency: draft.currency ?? (data?.currency as string) ?? "NPR",
      dateFormat: draft.dateFormat ?? (data?.dateFormat as string) ?? "YYYY-MM-DD",
      language: draft.language ?? (data?.language as string) ?? "en",
      calendarSystem: draft.calendarSystem ?? data?.calendarSystem ?? DEFAULT_CALENDAR_SYSTEM,
      city: draft.city ?? (data?.city as string) ?? "",
      state: draft.state ?? (data?.state as string) ?? "",
      zipCode: draft.zipCode ?? (data?.zipCode as string) ?? "",
      country: draft.country ?? (data?.country as string) ?? "Nepal",
    }),
    [draft, data]
  );

  const handleChange = useCallback((key: ProfileFieldKey, value: ProfileFieldValue) => {
    setFieldErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setDraft((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleReset = useCallback(() => {
    setDraft({});
    setFieldErrors({});
  }, []);

  const showErrors = useCallback((errors: Record<string, string>) => {
    setFieldErrors(errors);
    const firstField = Object.keys(errors)[0];
    const section = firstField ? sectionForField(firstField) : undefined;
    if (section) setActiveSection(section);
    return firstField;
  }, []);

  const mutation = useMutation({
    mutationFn: async () => {
      const payload: SchoolProfileInput = {
        schoolName: form.schoolName.trim(),
        schoolNamePrefix: form.schoolNamePrefix?.trim() || "",
        address: form.address?.trim() || "",
        phone: form.phone?.trim() || "",
        email: form.email?.trim() || "",
        pan: form.pan?.trim() || "",
        registrationNo: form.registrationNo?.trim() || "",
        logoUrl: form.logoUrl?.trim() || "",
        receiptPrefix: form.receiptPrefix.trim().toUpperCase(),
        receiptFooter: form.receiptFooter?.trim() || "",
        shortName: form.shortName?.trim() || "",
        establishedYear: form.establishedYear ? Number(form.establishedYear) : undefined,
        motto: form.motto?.trim() || "",
        website: form.website?.trim() || "",
        secondaryPhone: form.secondaryPhone?.trim() || "",
        supportEmail: form.supportEmail?.trim() || "",
        timezone: form.timezone || "Asia/Kathmandu",
        currency: form.currency || "NPR",
        dateFormat: form.dateFormat || "YYYY-MM-DD",
        language: form.language || "en",
        calendarSystem: form.calendarSystem,
        city: form.city?.trim() || "",
        state: form.state?.trim() || "",
        zipCode: form.zipCode?.trim() || "",
        country: form.country?.trim() || "Nepal",
      };

      const parsed = schoolProfileSchema.safeParse(payload);
      if (!parsed.success) {
        const errors: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] ?? "form");
          if (!errors[key]) errors[key] = issue.message;
        }
        showErrors(errors);
        const first = parsed.error.issues[0];
        throw new Error(first ? `${String(first.path[0])}: ${first.message}` : "Validation failed");
      }
      setFieldErrors({});
      return accountingApi.updateSchoolProfile(payload);
    },
    onSuccess: async () => {
      toast.success("School settings updated");
      setDraft({});
      setFieldErrors({});
      await queryClient.invalidateQueries({ queryKey: ["accounting", "school-profile"] });
      await queryClient.invalidateQueries({ queryKey: ["school-profile"] });
      await queryClient.invalidateQueries({ queryKey: ["schoolBrand"] });
      await queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    },
    onError: (err: unknown) => {
      if (err instanceof ApiClientError && err.details) {
        const parsed = parseFieldErrors(err.details);
        if (Object.keys(parsed).length > 0) {
          const firstField = showErrors(parsed);
          toast.error(`${firstField}: ${parsed[firstField]}`);
          return;
        }
      }
      toast.error(err instanceof Error ? err.message : "Failed to update school settings");
    },
  });

  const errorCounts = useMemo(() => {
    const counts: Partial<Record<SectionId, number>> = {};
    for (const field of Object.keys(fieldErrors)) {
      const id = sectionForField(field);
      if (id) counts[id] = (counts[id] ?? 0) + 1;
    }
    return counts;
  }, [fieldErrors]);

  if (profileQuery.isLoading) {
    return (
      <Card className="p-5 dark:border-gray-700 dark:bg-gray-800">
        <p className="text-sm text-gray-500">Loading school profile…</p>
      </Card>
    );
  }

  if (profileQuery.isError) {
    return (
      <Card className="p-5 dark:border-gray-700 dark:bg-gray-800">
        <p className="text-sm text-red-600">Failed to load school profile.</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => profileQuery.refetch()}>
          Retry
        </Button>
      </Card>
    );
  }

  const active = SECTIONS.find((s) => s.id === activeSection) ?? SECTIONS[0];
  const ActiveComponent = active.Component;

  return (
    <Card className="overflow-hidden p-0 dark:border-gray-700 dark:bg-gray-800">
      <div className="flex flex-col md:flex-row">
        <nav
          aria-label="Profile sections"
          className="flex shrink-0 gap-1 overflow-x-auto border-b bg-gray-50/60 p-2 md:w-56 md:flex-col md:border-b-0 md:border-r dark:border-gray-700 dark:bg-gray-900/30"
        >
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveSection(id)}
              aria-current={id === activeSection ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-left text-sm font-medium transition",
                id === activeSection
                  ? "bg-white text-blue-600 shadow-sm dark:bg-gray-800 dark:text-blue-400"
                  : "text-gray-600 hover:bg-white/70 dark:text-gray-300 dark:hover:bg-gray-800/60"
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span className="flex-1">{label}</span>
              {!!errorCounts[id] && (
                <span className="rounded-full bg-red-100 px-1.5 text-xs font-semibold text-red-700">
                  {errorCounts[id]}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="min-w-0 flex-1">
          <div className="p-5">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{active.label}</h3>
            <p className="mb-5 mt-1 text-sm text-gray-600 dark:text-gray-400">{active.description}</p>
            <ActiveComponent form={form} errors={fieldErrors} onChange={handleChange} locks={locks} />
          </div>

          <div className="flex items-center justify-between gap-3 border-t bg-gray-50/60 px-5 py-3 dark:border-gray-700 dark:bg-gray-900/30">
            <p className="text-xs text-gray-500">
              {hasEdited ? "You have unsaved changes across sections." : "All changes saved."}
            </p>
            <div className="flex gap-2">
              {hasEdited && (
                <Button variant="outline" onClick={handleReset} disabled={mutation.isPending}>
                  Reset
                </Button>
              )}
              <Button
                onClick={() => mutation.mutate()}
                disabled={mutation.isPending || !hasEdited}
                className="min-w-[120px]"
              >
                {mutation.isPending ? "Saving…" : "Save Settings"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
