"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useI18n } from "@/i18n/client";
import { localDigits } from "@/i18n/digits";

const DAY = 24 * 60 * 60 * 1000;
// Arabic dates keep Western digits, as on the rest of the page.
const DATE_FORMATS = {
  en: new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }),
  ar: new Intl.DateTimeFormat("ar-AE-u-nu-arab", { weekday: "long", day: "numeric", month: "long" }),
};

/** Midnight today in the browser; null during server rendering, so the two never disagree. */
const noopSubscribe = () => () => {};
const todayInBrowser = () => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now.getTime();
};
const noDateOnServer = () => null;

/**
 * Date selector: three weeks from the start of this week, past days disabled.
 * The grid fades at its edges like the Figma card.
 */
export function DateSelector() {
  const { locale, t } = useI18n();
  const longDate = DATE_FORMATS[locale];
  const today = useSyncExternalStore(noopSubscribe, todayInBrowser, noDateOnServer);
  const [picked, setPicked] = useState<number | null>(null);
  // Until the visitor picks a day, preselect three days from today, as the Figma card shows a chosen date.
  const selected = picked ?? (today === null ? null : today + 3 * DAY);

  const days = useMemo(() => {
    if (today === null) return [];
    const start = new Date(today);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7)); // Monday of this week
    return Array.from({ length: 21 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [today]);

  return (
    <div className="relative">
      <div
        className="mx-auto grid max-w-[22rem] grid-cols-7 gap-[6px] lg:[&>*:nth-child(n+15)]:hidden [mask-image:radial-gradient(ellipse_80%_100%_at_50%_0%,#000_45%,transparent_95%)]"
        role="radiogroup"
        aria-label={t.care.dayLabel}
      >
        {days.length === 0
          ? Array.from({ length: 21 }, (_, i) => <span key={i} className="aspect-square min-h-9 rounded-md bg-white/60" />)
          : days.map((d) => {
              const time = d.getTime();
              const past = today !== null && time < today;
              const isSelected = time === selected;
              return (
                <button
                  key={time}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={past ? `${longDate.format(d)}${locale === "ar" ? "، " : ", "}${t.care.unavailable}` : longDate.format(d)}
                  disabled={past}
                  onClick={() => setPicked(time)}
                  className={`grid aspect-square min-h-9 place-items-center rounded-md font-body text-sm font-semibold transition-[background-color,color,transform,box-shadow] duration-200 ${
                    isSelected
                      ? "scale-110 bg-sand-deep text-white shadow-[0_8px_16px_-8px_rgba(122,92,69,0.9)]"
                      : past
                        ? "cursor-not-allowed bg-white/50 text-black/30"
                        : "bg-white text-black hover:-translate-y-0.5 hover:bg-[#efe6d8]"
                  }`}
                >
                  {localDigits(d.getDate(), locale)}
                </button>
              );
            })}
      </div>
      <p className="sr-only" aria-live="polite">
        {selected !== null && (
          <>
            {t.care.selected} <span className="font-semibold text-black">{longDate.format(new Date(selected))}</span>
          </>
        )}
      </p>
    </div>
  );
}
