"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/i18n/client";

/**
 * Two rows of option chips drifting in opposite directions (as in Figma).
 * Chips are toggle buttons; the rows pause on hover or keyboard focus.
 * With reduced motion the rows stop and become scrollable (see globals.css).
 */
export function ChipMarquee() {
  const { t } = useI18n();
  const chipsInOrder = t.care.chips.map((label, index) => ({ label, index }));
  // Chips are tracked by position, so a choice survives a language change of the labels.
  const [selected, setSelected] = useState<number[]>([0]);
  const toggle = (chip: number) =>
    setSelected((s) => (s.includes(chip) ? s.filter((c) => c !== chip) : [...s, chip]));

  const row = (direction: "left" | "right", offset: number) => {
    // Rotate the second row so the two rows do not line up.
    const chips = [...chipsInOrder.slice(offset), ...chipsInOrder.slice(0, offset)];
    return (
      <div className="marquee -mx-[30px] overflow-hidden px-0 py-1 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
        <div className="marquee-track flex w-max gap-3" data-direction={direction}>
          {[0, 1].map((copy) => (
            <div key={copy} className="flex gap-3" {...(copy === 1 ? { "data-duplicate": "", "aria-hidden": true } : {})}>
              {chips.map((chip) => {
                const on = selected.includes(chip.index);
                return (
                  <button
                    key={chip.index}
                    type="button"
                    aria-pressed={on}
                    tabIndex={copy === 1 ? -1 : undefined}
                    onClick={() => toggle(chip.index)}
                    className={`flex h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-[30px] px-6 font-body text-[1.0625rem] font-medium transition-[background-color,color,transform] duration-200 active:scale-95 ${
                      on ? "bg-blue text-white" : "bg-white text-black hover:bg-[#efe6d8]"
                    }`}
                  >
                    {on && <Check aria-hidden="true" className="size-4" />}
                    {chip.label}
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
    <div className="space-y-3" role="group" aria-label={t.care.chipsLabel}>
      {row("left", 0)}
      {row("right", 2)}
    </div>
  );
}
