"use client";

import useEmblaCarousel from "embla-carousel-react";
import { WheelGesturesPlugin } from "embla-carousel-wheel-gestures";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useCallback, useEffect, useId, useState } from "react";
import { useI18n } from "@/i18n/client";
import { localDigits } from "@/i18n/digits";
import { format } from "@/i18n/format";

type CarouselProps = {
  label: string;
  children: React.ReactNode[];
  /** Classes for each slide, mainly its width at each breakpoint. */
  slideClassName: string;
  /** "light" for controls on the blue background. */
  tone?: "light" | "dark";
  /** Hide the controls on wide screens when every card already fits. */
  hideControlsWhenStatic?: boolean;
  controlsClassName?: string;
};

/**
 * Embla carousel: touch swipe, trackpad scroll, previous and next buttons that are disabled
 * at either end, and keyboard arrows when focus is inside the carousel.
 */
export function Carousel({
  label,
  children,
  slideClassName,
  tone = "light",
  hideControlsWhenStatic = false,
  controlsClassName = "",
}: CarouselProps) {
  const { locale, t } = useI18n();
  const rtl = locale === "ar";
  const [viewportRef, api] = useEmblaCarousel(
    // In Arabic the cards run right to left, so "next" moves to the left.
    { align: "start", containScroll: "trimSnaps", dragFree: false, duration: 28, direction: rtl ? "rtl" : "ltr" },
    [WheelGesturesPlugin({ forceWheelAxis: "x" })],
  );
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const [position, setPosition] = useState({ index: 0, total: 0 });
  const id = useId();

  const update = useCallback(() => {
    if (!api) return;
    setCanPrev(api.canScrollPrev());
    setCanNext(api.canScrollNext());
    setPosition({ index: api.selectedScrollSnap(), total: api.scrollSnapList().length });
  }, [api]);

  useEffect(() => {
    if (!api) return;
    const frame = requestAnimationFrame(update);
    api.on("select", update).on("reInit", update).on("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      api.off("select", update).off("reInit", update).off("resize", update);
    };
  }, [api, update]);

  const isStatic = !canPrev && !canNext;
  const btn =
    tone === "light"
      ? "border-white text-white enabled:hover:bg-white enabled:hover:text-blue disabled:border-transparent disabled:bg-white/20 disabled:text-white/60"
      : "border-black text-black enabled:hover:bg-black enabled:hover:text-white disabled:border-transparent disabled:bg-black/5 disabled:text-black/40";

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") (rtl ? api?.scrollNext() : api?.scrollPrev());
        if (e.key === "ArrowRight") (rtl ? api?.scrollPrev() : api?.scrollNext());
      }}
    >
      <div ref={viewportRef} className="overflow-visible">
        <ul id={id} className="flex touch-pan-y gap-4">
          {children.map((child, i) => (
            <li
              key={i}
              role="group"
              aria-roledescription="slide"
              aria-label={format(t.carousel.slide, { n: i + 1, total: children.length }, locale)}
              className={`min-w-0 shrink-0 ${slideClassName}`}
            >
              {child}
            </li>
          ))}
        </ul>
      </div>

      <div
        className={`mt-8 flex items-center gap-3 lg:mt-[41px] ${hideControlsWhenStatic && isStatic ? "hidden" : ""} ${controlsClassName}`}
      >
        <button
          type="button"
          aria-controls={id}
          aria-label={t.carousel.previous}
          disabled={!canPrev}
          onClick={() => api?.scrollPrev()}
          className={`grid h-[53px] w-[50px] place-items-center rounded-[14px] border transition-colors duration-200 ${btn}`}
        >
          <ArrowLeft aria-hidden="true" className="size-5 rtl:-scale-x-100" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          aria-controls={id}
          aria-label={t.carousel.next}
          disabled={!canNext}
          onClick={() => api?.scrollNext()}
          className={`grid h-[53px] w-[50px] place-items-center rounded-[14px] border transition-colors duration-200 ${btn}`}
        >
          <ArrowRight aria-hidden="true" className="size-5 rtl:-scale-x-100" strokeWidth={1.75} />
        </button>
        <p className={`ms-2 font-body text-sm ${tone === "light" ? "text-white/80" : "text-black/60"}`} aria-hidden="true" dir="ltr">
          {position.total > 0 && localDigits(`${position.index + 1} / ${position.total}`, locale)}
        </p>
      </div>
    </div>
  );
}
