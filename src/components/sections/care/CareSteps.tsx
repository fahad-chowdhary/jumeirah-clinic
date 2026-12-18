"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useState } from "react";
import { CARE_STEP_ICONS } from "@/data/content";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";

/** Three-step card: each icon is a button that shows its step's text. */
export function CareSteps() {
  const { locale, t } = useI18n();
  const steps = t.care.steps;
  const [active, setActive] = useState(0);
  const step = steps[active];

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center" role="tablist" aria-label={t.care.stepsTabs}>
        {steps.map((s, i) => (
          <div key={i} className="flex flex-1 items-center last:flex-none">
            <button
              type="button"
              role="tab"
              id={`care-step-${i}`}
              aria-selected={i === active}
              aria-controls="care-step-panel"
              aria-label={format(t.care.stepLabel, { n: i + 1, title: s.title.replace(/\.$/, "") }, locale)}
              onClick={() => setActive(i)}
              className={`relative grid size-14 shrink-0 place-items-center rounded-full bg-white transition-[box-shadow,transform] duration-300 hover:scale-105 ${
                i === active ? "shadow-[0_0_0_2px_var(--color-blue)]" : ""
              }`}
            >
              <Image src={CARE_STEP_ICONS[i]} alt="" width={40} height={40} className="size-10" />
            </button>
            {i < steps.length - 1 && (
              <span aria-hidden="true" className="mx-2.5 h-px flex-1 overflow-hidden bg-black/15">
                <span
                  className={`block h-full origin-left bg-blue rtl:origin-right transition-transform duration-500 ${
                    i < active ? "scale-x-100" : "scale-x-0"
                  }`}
                />
              </span>
            )}
          </div>
        ))}
      </div>

      <div
        id="care-step-panel"
        role="tabpanel"
        aria-labelledby={`care-step-${active}`}
        className="mt-auto pt-8 lg:pt-0"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
          >
            <h3 className="t-h4">{step.title}</h3>
            <p className="t-body mt-2.5 text-black/70">{step.text}</p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
