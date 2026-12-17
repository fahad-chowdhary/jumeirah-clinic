"use client";

import { useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useState } from "react";

const SLIDES = [1, 2, 3, 4, 5].map((n) => `/images/form-panel-${n}.webp`);
// The first two slides are repeated at the end so the loop can jump back without a visible seam.
const TRACK = [...SLIDES, ...SLIDES.slice(0, 2)];
/** Figma: 405 x 516 slides with a 20 px gap inside a 639 px tall panel. In container-height units: */
const SLIDE_CQH = (516 / 639) * 100;
const STEP_CQH = ((516 + 20) / 639) * 100;

/**
 * Vertical slideshow beside the form: one photo in full with the next one peeking below,
 * moving up every few seconds. Pauses on hover and stops when reduced motion is requested.
 */
export function ImagePanel() {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (reduce || paused) return;
    const timer = setInterval(() => {
      setAnimate(true);
      setIndex((i) => i + 1);
    }, 3800);
    return () => clearInterval(timer);
  }, [reduce, paused]);

  return (
    <div
      aria-hidden="true"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative h-full min-h-[28rem] overflow-hidden rounded-xl [container-type:size]"
    >
      <div
        className="flex flex-col"
        style={{
          gap: `${STEP_CQH - SLIDE_CQH}cqh`,
          transform: `translateY(-${index * STEP_CQH}cqh)`,
          transition: animate ? "transform 1100ms cubic-bezier(0.65, 0, 0.35, 1)" : "none",
        }}
        onTransitionEnd={() => {
          // After showing the repeated first slide, jump back to the real one without animating.
          if (index >= SLIDES.length) {
            setAnimate(false);
            setIndex(index - SLIDES.length);
          }
        }}
      >
        {TRACK.map((src, i) => (
          <div key={i} className="relative w-full shrink-0 overflow-hidden rounded-md" style={{ height: `${SLIDE_CQH}cqh` }}>
            <Image src={src} alt="" fill sizes="405px" className="object-cover object-top" />
          </div>
        ))}
      </div>
    </div>
  );
}
