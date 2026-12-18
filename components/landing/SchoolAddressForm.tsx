"use client";

import { ArrowRight } from "lucide-react";
import { type FormEvent, useCallback, useState, useSyncExternalStore } from "react";
import { schoolOrigin, slugFromAddress } from "@/lib/shared/hosts";
import { Input, Label } from "./fields";

const LAST_SCHOOL_KEY = "sk_last_school";

const noopSubscribe = () => () => {};
const readLastSchool = () => window.localStorage.getItem(LAST_SCHOOL_KEY) ?? "";

interface Props {
  appDomain: string;
  protocol: "http" | "https";
}

/** "Your school's address" → that school's own login page. */
export function SchoolAddressForm({ appDomain, protocol }: Props) {
  const lastSchool = useSyncExternalStore(noopSubscribe, readLastSchool, () => "");
  const [typed, setTyped] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const value = typed ?? lastSchool;
  const suffix = `.${appDomain.replace(/:\d+$/, "")}`;

  const onSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const slug = slugFromAddress(value, appDomain);
      if (!slug) {
        setError(true);
        return;
      }
      window.localStorage.setItem(LAST_SCHOOL_KEY, slug);
      // Another origin (the school's subdomain), so not a router navigation.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`${schoolOrigin(slug, appDomain, protocol)}/login`);
    },
    [value, appDomain, protocol],
  );

  return (
    <form onSubmit={onSubmit} noValidate className="mt-8 space-y-3">
      <Label htmlFor="school-address" className="text-[#061433]">
        Your school&apos;s address
      </Label>
      <div className="flex items-center rounded-md border border-input focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50">
        <Input
          id="school-address"
          autoFocus
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="yourschool"
          value={value}
          aria-invalid={error || undefined}
          aria-describedby={error ? "school-address-error" : undefined}
          onChange={(e) => {
            setTyped(e.target.value);
            setError(false);
          }}
          className="h-11 border-0 shadow-none focus-visible:ring-0"
        />
        <span className="shrink-0 pr-3 text-sm text-[#5B6782]">{suffix}</span>
      </div>
      {error && (
        <p id="school-address-error" className="text-sm text-destructive">
          Enter the address your school gave you, for example <strong>koshivalley</strong>.
        </p>
      )}
      <button
        type="submit"
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#02367B] px-5 text-sm font-semibold text-white transition hover:bg-[#012a60]"
      >
        Continue to sign in <ArrowRight className="size-4" aria-hidden />
      </button>
    </form>
  );
}
