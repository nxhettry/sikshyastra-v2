"use client";

import {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { CalendarX2, Check, ChevronDown, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type SearchSelectOption = {
  value: string;
  label: string;
  hint?: string;
  keywords?: string;
  disabled?: boolean;
  // Visual tone for the row. "holiday" gets an amber-tinted treatment with a
  // calendar-strike icon and an explicit divider above it; "default" is the
  // standard subject row.
  tone?: "default" | "holiday";
  // Optional short tag rendered as a chip on the right (e.g. subject code).
  // Distinct from `hint`, which is plain muted text.
  chip?: string;
  // When true, render a thin divider above this row to visually separate
  // groups (e.g. "Holiday" sitting under the subjects list).
  dividerBefore?: boolean;
};

export type SearchSelectHandle = {
  focus: () => void;
  open: () => void;
};

type Props = {
  value: string;
  onChange: (next: string, option: SearchSelectOption | null) => void;
  options: SearchSelectOption[];
  placeholder?: string;
  emptyLabel?: string;
  disabled?: boolean;
  className?: string;
  popoverClassName?: string;
  size?: "sm" | "md";
  invalid?: boolean;
  onKeyDownCapture?: (event: KeyboardEvent<HTMLButtonElement>) => void;
  ariaLabel?: string;
};

const normalize = (input: string) => input.trim().toLowerCase();

function SearchSelectInner(
  {
    value,
    onChange,
    options,
    placeholder = "Select…",
    emptyLabel = "No matches.",
    disabled = false,
    className,
    popoverClassName,
    size = "md",
    invalid = false,
    onKeyDownCapture,
    ariaLabel,
  }: Props,
  ref: React.Ref<SearchSelectHandle>,
) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [popoverStyle, setPopoverStyle] = useState<React.CSSProperties>({});

  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const portalRef = useRef<HTMLDivElement | null>(null);

  // Debounced query — keeps filter cheap when consumers pass large option lists.
  const [debouncedQuery, setDebouncedQuery] = useState("");
  useEffect(() => {
    const handle = window.setTimeout(() => setDebouncedQuery(query), 90);
    return () => window.clearTimeout(handle);
  }, [query]);

  const selected = useMemo(
    () => options.find((option) => option.value === value) ?? null,
    [options, value],
  );

  const filtered = useMemo(() => {
    const term = normalize(debouncedQuery);
    if (!term) return options;
    return options.filter((option) => {
      const haystack = normalize(`${option.label} ${option.hint ?? ""} ${option.keywords ?? ""}`);
      return haystack.includes(term);
    });
  }, [debouncedQuery, options]);

  useImperativeHandle(
    ref,
    () => ({
      focus: () => buttonRef.current?.focus(),
      open: () => setOpen(true),
    }),
    [],
  );

  // Outside-click closes the popover. Check both the trigger wrapper and the
  // portal card (which lives in document.body, outside the wrapper's subtree).
  useEffect(() => {
    if (!open) return;
    const handle = (event: MouseEvent) => {
      const target = event.target as Node;
      if (wrapperRef.current?.contains(target)) return;
      if (portalRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open]);

  // Pick the right positioning strategy based on ancestors.
  //
  // - If an ancestor has a CSS `transform` (e.g. Radix Dialog content uses
  //   translate(-50%,-50%) to center itself), `position: fixed` re-anchors to
  //   that ancestor instead of the viewport — so we fall back to `absolute`
  //   inside the wrapper. Clipping by overflow isn't an issue inside a dialog
  //   because the dialog scrolls as one unit.
  //
  // - Otherwise (e.g. inside the schedule table's `overflow-auto` container)
  //   we use `position: fixed` with viewport coordinates so the popover
  //   escapes the table's clipping and floats above sticky headers and
  //   neighboring cells.
  const hasTransformedAncestor = useCallback(() => {
    if (typeof window === "undefined") return false;
    let node: HTMLElement | null = wrapperRef.current?.parentElement ?? null;
    while (node && node !== document.body) {
      const style = window.getComputedStyle(node);
      // Check both `transform` (Tailwind v3 / legacy) and the standalone
      // `translate`/`rotate`/`scale` individual transform properties introduced
      // in CSS Transforms Level 2 and used by Tailwind v4. All of these create
      // a containing block for `position: fixed` descendants.
      if (style.transform && style.transform !== "none") return true;
      if (style.translate && style.translate !== "none") return true;
      if (style.rotate && style.rotate !== "none") return true;
      if (style.scale && style.scale !== "1" && style.scale !== "none") return true;
      node = node.parentElement;
    }
    return false;
  }, []);

  const updatePosition = useCallback(() => {
    if (!buttonRef.current || !wrapperRef.current) return;
    const wrapperRect = wrapperRef.current.getBoundingClientRect();
    const buttonRect = buttonRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - buttonRect.bottom;
    const spaceAbove = buttonRect.top;
    const dropUp = spaceBelow < 220 && spaceAbove > spaceBelow;
    // Min 240 reads well for subject names + code chip; clamp to wrapper width.
    const width = Math.max(wrapperRect.width, 240);

    if (hasTransformedAncestor()) {
      // Absolute mode — inside a Radix Dialog (or any transformed ancestor).
      setPopoverStyle({
        position: "absolute",
        top: dropUp ? undefined : buttonRect.height + 4,
        bottom: dropUp ? buttonRect.height + 4 : undefined,
        left: 0,
        width,
        zIndex: 80,
      });
      return;
    }

    // Fixed mode — viewport coords. This lets the popover float above sticky
    // table headers and escape `overflow: hidden/auto` ancestors (e.g. the
    // schedule grid's scroll container that was clipping subsequent cells).
    setPopoverStyle({
      position: "fixed",
      top: dropUp ? undefined : buttonRect.bottom + 4,
      bottom: dropUp ? window.innerHeight - buttonRect.top + 4 : undefined,
      left: buttonRect.left,
      width,
      // Sticky thead in the schedule table uses z-20/30; Radix Dialog overlay
      // is z-50. 100 keeps us above both for plain pages, while the absolute
      // branch handles the dialog case.
      zIndex: 100,
    });
  }, [hasTransformedAncestor]);

  // Reset query + active index whenever the popover toggles. Auto-focus input.
  useLayoutEffect(() => {
    if (!open) {
      setQuery("");
      setDebouncedQuery("");
      setActiveIndex(0);
      return;
    }
    updatePosition();
    inputRef.current?.focus();
    const selectedIndex = filtered.findIndex((option) => option.value === value);
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    // We deliberately want this to run once per open transition; filtered will
    // settle into the debounced state after.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Keep position in sync while the dropdown is open (scroll, resize).
  useEffect(() => {
    if (!open) return;
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    setActiveIndex((prev) => {
      if (filtered.length === 0) return 0;
      if (prev >= filtered.length) return filtered.length - 1;
      return prev;
    });
  }, [filtered.length, open]);

  // Keep the active row visible while arrowing.
  useEffect(() => {
    if (!open) return;
    const node = listRef.current?.querySelector<HTMLElement>(
      `[data-row-index="${activeIndex}"]`,
    );
    node?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  const commitOption = useCallback(
    (option: SearchSelectOption | null) => {
      if (!option || option.disabled) return;
      onChange(option.value, option);
      setOpen(false);
      // Return focus to the trigger so keyboard nav stays sensible.
      buttonRef.current?.focus();
    },
    [onChange],
  );

  const handleTriggerKey = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>) => {
      onKeyDownCapture?.(event);
      if (event.defaultPrevented) return;
      if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        setOpen(true);
      }
    },
    [onKeyDownCapture],
  );

  const handleListKey = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((prev) => Math.min(prev + 1, Math.max(filtered.length - 1, 0)));
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((prev) => Math.max(prev - 1, 0));
      } else if (event.key === "Enter") {
        event.preventDefault();
        commitOption(filtered[activeIndex] ?? null);
      } else if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
      } else if (event.key === "Tab") {
        setOpen(false);
      }
    },
    [activeIndex, commitOption, filtered],
  );

  const heightClass = size === "sm" ? "h-9" : "h-10";
  const selectedIsHoliday = selected?.tone === "holiday";

  return (
    <div ref={wrapperRef} className={cn("relative w-full", className)}>
      <button
        type="button"
        ref={buttonRef}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKey}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-md border px-3 text-sm shadow-xs outline-none transition-colors",
          "focus-visible:border-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-500/30",
          heightClass,
          disabled && "cursor-not-allowed opacity-60",
          // Holiday-selected trigger gets an amber tint so the table is
          // scannable at a glance: "this cell is a holiday, not a subject".
          selectedIsHoliday
            ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-200"
            : "bg-white text-gray-900 dark:bg-gray-900 dark:text-white",
          invalid
            ? "border-red-400 focus-visible:border-red-500 dark:border-red-500"
            : !selectedIsHoliday && "border-gray-200 dark:border-gray-700",
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {selectedIsHoliday && <CalendarX2 className="h-3.5 w-3.5 shrink-0" />}
          <span
            className={cn(
              "min-w-0 truncate text-left",
              !selected && "text-gray-400 dark:text-gray-500",
            )}
          >
            {selected ? selected.label : placeholder}
          </span>
          {selected?.chip && (
            <span
              className={cn(
                "shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide",
                selectedIsHoliday
                  ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-200"
                  : "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-200",
              )}
            >
              {selected.chip}
            </span>
          )}
        </span>
        <ChevronDown
          className={cn("h-4 w-4 shrink-0 text-gray-400 transition-transform", open && "rotate-180")}
        />
      </button>

      {open && (
        // Render the popover as an in-tree sibling (not portalled to
        // document.body). Position is `fixed`, computed from the trigger rect,
        // so it still escapes overflow-hidden ancestors visually. Keeping it
        // inside the React/DOM subtree is required so that Radix Dialog's
        // outside-click detector (DismissableLayer) treats option clicks as
        // *inside* the dialog — otherwise the dialog dismisses on every pick
        // and the selection never commits.
        <div ref={portalRef} style={popoverStyle}>
        <Card
          className={cn(
            // Reset Card's default `py-6` / `gap-6` — popover is dense.
            "gap-0 overflow-hidden border-gray-200 py-0 shadow-xl ring-1 ring-black/5 dark:border-gray-700",
            popoverClassName,
          )}
          role="dialog"
        >
          {/* Sticky search header — stays visible while scrolling long lists. */}
          <div className="sticky top-0 z-10 border-b border-gray-100 bg-white p-2 dark:border-gray-800 dark:bg-gray-900">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
              <Input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={handleListKey}
                placeholder="Search..."
                className="h-8 pl-7 text-sm"
                spellCheck={false}
                autoComplete="off"
              />
            </div>
          </div>
          <div
            ref={listRef}
            role="listbox"
            className="max-h-72 overflow-auto p-1"
          >
            {filtered.length === 0 && (
              <p className="px-2 py-4 text-center text-xs text-gray-500">{emptyLabel}</p>
            )}
            {filtered.map((option, index) => {
              const isActive = index === activeIndex;
              const isSelected = option.value === value;
              const isHolidayTone = option.tone === "holiday";
              return (
                <div key={option.value}>
                  {option.dividerBefore && index > 0 && (
                    <div className="my-1 border-t border-dashed border-gray-200 dark:border-gray-700" />
                  )}
                  <button
                    type="button"
                    data-row-index={index}
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => commitOption(option)}
                    disabled={option.disabled}
                    className={cn(
                      "group flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors",
                      isActive && !isHolidayTone &&
                        "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-200",
                      isActive && isHolidayTone &&
                        "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-200",
                      !isActive && isHolidayTone &&
                        "text-amber-700 dark:text-amber-300",
                      isSelected && "font-semibold",
                      option.disabled && "cursor-not-allowed opacity-50",
                    )}
                  >
                    {/* Leading icon column — check when selected, holiday icon
                        for holiday rows, blank gutter otherwise to keep labels
                        aligned. */}
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                      {isSelected ? (
                        <Check className="h-4 w-4" />
                      ) : isHolidayTone ? (
                        <CalendarX2 className="h-4 w-4" />
                      ) : null}
                    </span>

                    <span className="min-w-0 flex-1 truncate">{option.label}</span>

                    {option.chip && (
                      <span
                        className={cn(
                          "shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide",
                          isHolidayTone
                            ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-200"
                            : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
                        )}
                      >
                        {option.chip}
                      </span>
                    )}
                    {option.hint && !option.chip && (
                      <span className="shrink-0 text-[11px] text-gray-500 dark:text-gray-400">
                        {option.hint}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </Card>
        </div>
      )}
    </div>
  );
}

const ForwardedSearchSelect = forwardRef(SearchSelectInner);

export const SearchSelect = memo(ForwardedSearchSelect) as typeof ForwardedSearchSelect;
