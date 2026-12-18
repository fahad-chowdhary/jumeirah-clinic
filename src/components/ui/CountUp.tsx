"use client";

import { animate, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { localDigits } from "@/i18n/digits";

type CountUpProps = { to: number; pad?: number; suffix?: string; duration?: number };

const pad0 = (n: number, pad: number) => String(Math.round(n)).padStart(pad, "0");

/** Counts from 0 to `to` once the number scrolls into view. Screen readers get the final value only. */
export function CountUp({ to, pad = 0, suffix = "", duration = 1.6 }: CountUpProps) {
  const { locale } = useI18n();
  // No leading zero on the Arabic page: the Arabic zero is a dot, so "٠٢" would read like "•٢".
  const format = (n: number, pad: number) => localDigits(pad0(n, locale === "ar" ? 0 : pad), locale);
  // A degree sign after Arabic digits looks like ٥ (a small circle), so it is drawn raised and smaller.
  const unit = locale === "ar" && suffix === "°" ? <span className="ms-0.5 align-super font-body text-[0.55em]">{suffix}</span> : suffix;
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduce = useReducedMotion();
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!inView || reduce) return;
    const controls = animate(0, to, { duration, ease: [0.16, 1, 0.3, 1], onUpdate: setValue });
    return () => controls.stop();
  }, [inView, reduce, to, duration]);

  const shown = reduce && inView ? to : value;

  // dir="ltr": numbers like "14+" keep their order on the Arabic page too.
  return (
    <span ref={ref} dir="ltr">
      <span aria-hidden="true">
        {format(shown, pad)}
        {unit}
      </span>
      <span className="sr-only">
        {format(to, pad)}
        {suffix}
      </span>
    </span>
  );
}
