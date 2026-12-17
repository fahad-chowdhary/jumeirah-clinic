"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { CARE_CHIPS } from "@/data/content";

/**
 * Two rows of option chips drifting in opposite directions (as in Figma).
 * Chips are toggle buttons; the rows pause on hover or keyboard focus.
 * With reduced motion the rows stop and become scrollable (see globals.css).
 */
export function ChipMarquee() {
  const [selected, setSelected] = useState<string[]>(["Understand your needs"]);
  const toggle = (chip: string) =>
    setSelected((s) => (s.includes(chip) ? s.filter((c) => c !== chip) : [...s, chip]));

  const row = (direction: "left" | "right", offset: number) => {
    // Rotate the second row so the two rows do not line up.
    const chips = [...CARE_CHIPS.slice(offset), ...CARE_CHIPS.slice(0, offset)];
    return (
      <div className="marquee -mx-[30px] overflow-hidden px-0 py-1 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
        <div className="marquee-track flex w-max gap-3" data-direction={direction}>
          {[0, 1].map((copy) => (
            <div key={copy} className="flex gap-3" {...(copy === 1 ? { "data-duplicate": "", "aria-hidden": true } : {})}>
              {chips.map((chip) => {
                const on = selected.includes(chip);
                return (
                  <button
                    key={chip}
                    type="button"
                    aria-pressed={on}
                    tabIndex={copy === 1 ? -1 : undefined}
                    onClick={() => toggle(chip)}
                    className={`flex h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-[30px] px-6 font-body text-[1.0625rem] font-medium transition-[background-color,color,transform] duration-200 active:scale-95 ${
                      on ? "bg-blue text-white" : "bg-white text-black hover:bg-[#efe6d8]"
                    }`}
                  >
                    {on && <Check aria-hidden="true" className="size-4" />}
                    {chip}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-3" role="group" aria-label="What matters to you? Choose any that apply">
      {row("left", 0)}
      {row("right", 2)}
    </div>
  );
}
