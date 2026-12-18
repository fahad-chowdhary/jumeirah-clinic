"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import { localDigits } from "@/i18n/digits";
import {
  addDays,
  addMonths,
  clinicNow,
  formatLongDate,
  formatMonth,
  formatSlotDate,
  monthGrid,
  monthOf,
  weekdayNames,
  weekStartOf,
} from "@/lib/booking";

export type DatePickerLabels = {
  placeholder: string;
  label: string;
  prev: string;
  next: string;
  today: string;
  unavailable: string;
  selected: string;
};

type DatePickerProps = {
  id: string;
  locale: Locale;
  /** "YYYY-MM-DD" or "" */
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  /** First and last bookable dates. Undefined until the browser has worked them out. */
  min?: string;
  max?: string;
  labels: DatePickerLabels;
  invalid?: boolean;
  describedBy?: string;
  /** React Hook Form's ref, so a wrong date can move focus to this field. */
  buttonRef?: (node: HTMLButtonElement | null) => void;
};

/**
 * Date field with a calendar in the page's language: month and day names, week start, reading
 * direction and the shown date all follow the page (English or Arabic), whatever language the
 * visitor's browser is set to. The browser's own date input cannot do that.
 *
 * Keyboard: arrow keys move by day and week (mirrored on the Arabic page), Page Up / Page Down by
 * month, Home / End to the start and end of the week, Enter or Space picks, Escape closes.
 * Days outside the bookable range (src/lib/booking.ts) are shown but cannot be picked.
 */
export function DatePicker({ id, locale, value, onChange, onBlur, min, max, labels, invalid, describedBy, buttonRef }: DatePickerProps) {
  const rtl = locale === "ar";
  const panelId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLTableElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState("");
  const [month, setMonth] = useState("");
  // Today at the clinic, read when the calendar opens (the page itself is prebuilt).
  const [today, setToday] = useState("");

  const bookable = (date: string) => Boolean(min && max && date >= min && date <= max);
  const clamp = (date: string) => (min && date < min ? min : max && date > max ? max : date);

  function openCalendar() {
    const now = clinicNow().date;
    setToday(now);
    const start = clamp(value || min || now);
    setFocused(start);
    setMonth(monthOf(start));
    setOpen(true);
  }

  function close(returnFocus: boolean) {
    setOpen(false);
    onBlur();
    if (returnFocus) triggerRef.current?.focus();
  }

  function pick(date: string) {
    if (!bookable(date)) return;
    onChange(date);
    close(true);
  }

  function moveTo(date: string) {
    const next = clamp(date);
    setFocused(next);
    setMonth(monthOf(next));
  }

  // Keep keyboard focus on the highlighted day while the calendar is open.
  useEffect(() => {
    if (!open || !focused) return;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${focused}"]`)?.focus();
  }, [open, focused, month]);

  // Clicking or tapping outside closes it.
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- close only changes with onBlur
  }, [open]);

  function onDayKey(event: KeyboardEvent, date: string) {
    const back = rtl ? 1 : -1; // ArrowLeft moves toward the start of the line
    const weekStart = weekStartOf(locale);
    const dayOfWeek = (new Date(`${date}T00:00:00Z`).getUTCDay() - weekStart + 7) % 7;
    const moves: Record<string, () => string> = {
      ArrowLeft: () => addDays(date, back),
      ArrowRight: () => addDays(date, -back),
      ArrowUp: () => addDays(date, -7),
      ArrowDown: () => addDays(date, 7),
      PageUp: () => `${addMonths(monthOf(date), -1)}-${date.slice(8)}`,
      PageDown: () => `${addMonths(monthOf(date), 1)}-${date.slice(8)}`,
      Home: () => addDays(date, -dayOfWeek),
      End: () => addDays(date, 6 - dayOfWeek),
    };
    if (moves[event.key]) {
      event.preventDefault();
      let target = moves[event.key]();
      // Page Up/Down from the 31st into a shorter month: use that month's last day.
      while (Number.isNaN(new Date(`${target}T00:00:00Z`).getTime()) || new Date(`${target}T00:00:00Z`).toISOString().slice(0, 10) !== target) {
        target = `${target.slice(0, 8)}${String(Number(target.slice(8)) - 1).padStart(2, "0")}`;
      }
      moveTo(target);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close(true);
    }
  }

  const minMonth = min ? monthOf(min) : "";
  const maxMonth = max ? monthOf(max) : "";
  const weekdays = weekdayNames(locale);
  const Prev = rtl ? ChevronRight : ChevronLeft;
  const Next = rtl ? ChevronLeft : ChevronRight;

  return (
    <div
      ref={wrapperRef}
      className="relative mt-[7px]"
      onBlur={(event) => {
        // Tabbing out of the field and its calendar closes the calendar.
        if (open && !wrapperRef.current?.contains(event.relatedTarget as Node | null)) close(false);
      }}
    >
      <button
        ref={(node) => {
          triggerRef.current = node;
          buttonRef?.(node);
        }}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onClick={() => (open ? close(false) : openCalendar())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !open) {
            event.preventDefault();
            openCalendar();
          }
        }}
        className="field flex cursor-pointer items-center justify-between gap-2 pe-4 text-start"
      >
        <span className={value ? "truncate" : "truncate text-black/50"}>{value ? formatSlotDate(value, locale) : labels.placeholder}</span>
        <CalendarDays aria-hidden="true" className="size-4 shrink-0 text-[#a88e78]" />
      </button>

      {open && month && (
        <div
          id={panelId}
          role="dialog"
          aria-label={labels.label}
          className="absolute start-0 top-full z-40 mt-2 w-[min(20.5rem,calc(100vw-2.5rem))] rounded-[1.25rem] border border-[#ece6dc] bg-white p-3 shadow-[0_24px_48px_-20px_rgba(0,0,0,0.35)] motion-safe:animate-[calendar-in_160ms_ease-out]"
        >
          <div className="flex items-center justify-between gap-2 px-1 pb-2">
            <button
              type="button"
              aria-label={labels.prev}
              disabled={!minMonth || month <= minMonth}
              onClick={() => setMonth(addMonths(month, -1))}
              className="grid size-9 place-items-center rounded-full text-black/70 transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <Prev aria-hidden="true" className="size-4" />
            </button>
            <p aria-live="polite" className="font-heading text-[1.0625rem] font-semibold">
              {formatMonth(month, locale)}
            </p>
            <button
              type="button"
              aria-label={labels.next}
              disabled={!maxMonth || month >= maxMonth}
              onClick={() => setMonth(addMonths(month, 1))}
              className="grid size-9 place-items-center rounded-full text-black/70 transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <Next aria-hidden="true" className="size-4" />
            </button>
          </div>

          <table ref={gridRef} role="grid" aria-label={formatMonth(month, locale)} className="w-full border-collapse text-center">
            <thead>
              <tr>
                {weekdays.map((day) => (
                  <th key={day.long} scope="col" abbr={day.long} className="pb-1 text-xs font-medium text-black/45">
                    {day.short}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {monthGrid(month, weekStartOf(locale)).map((week, row) => (
                <tr key={row}>
                  {week.map((date, col) => {
                    if (!date) return <td key={col} />;
                    const enabled = bookable(date);
                    const selected = date === value;
                    const isToday = date === today;
                    const name = [formatLongDate(date, locale), isToday && labels.today, selected && labels.selected, !enabled && labels.unavailable]
                      .filter(Boolean)
                      .join(rtl ? "، " : ", ");
                    return (
                      <td key={date} className="p-0.5">
                        <button
                          type="button"
                          data-date={date}
                          tabIndex={date === focused ? 0 : -1}
                          aria-label={name}
                          aria-pressed={selected}
                          aria-disabled={!enabled}
                          onClick={() => pick(date)}
                          onKeyDown={(event) => onDayKey(event, date)}
                          className={`relative mx-auto grid size-10 place-items-center rounded-full text-[0.9375rem] tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue ${
                            selected
                              ? "bg-sand-deep font-semibold text-white"
                              : enabled
                                ? `cursor-pointer hover:bg-cream ${isToday ? "font-semibold text-blue" : "text-black"}`
                                : "cursor-not-allowed text-black/25"
                          }`}
                        >
                          {localDigits(Number(date.slice(8)), locale)}
                          {isToday && !selected && (
                            <span aria-hidden="true" className={`absolute bottom-1 size-1 rounded-full ${enabled ? "bg-blue" : "bg-black/25"}`} />
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
