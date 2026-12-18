"use client";

import { motion } from "motion/react";
import Image from "next/image";
import { Arrow } from "@/components/ui/Arrow";
import { useI18n } from "@/i18n/client";

const ease = [0.22, 1, 0.36, 1] as const;
const rise = (delay: number) => ({
  initial: { opacity: 0, y: 32 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.9, ease, delay },
});

export function Hero() {
  const { t } = useI18n();
  return (
    <section
      id="top"
      aria-labelledby="hero-title"
      className="on-dark relative isolate flex h-[100svh] min-h-[38rem] max-h-[56rem] items-end overflow-hidden bg-[#2b2520] text-white lg:h-[898px] lg:max-h-none"
    >
      <motion.div
        className="absolute inset-0 -z-20"
        initial={{ scale: 1.08 }}
        animate={{ scale: 1 }}
        transition={{ duration: 1.8, ease }}
      >
        <Image
          src="/images/hero.webp"
          alt={t.hero.imageAlt}
          fill
          preload
          fetchPriority="high"
          sizes="100vw"
          className="object-cover object-[72%_center] lg:object-center"
        />
      </motion.div>
      {/* Figma: black gradient from transparent to solid over the lower 73%; deeper on phones for text contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 -z-10 h-[85%] bg-gradient-to-b from-black/0 via-black/55 to-black/90 lg:h-[73%] lg:via-black/40 lg:to-black"
      />

      <div className="container-x pb-10 sm:pb-16 lg:pb-[111px]">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,634fr)_minmax(0,522fr)] lg:items-end lg:justify-between lg:gap-[92px]">
          <motion.h1 id="hero-title" className="t-display max-w-[40rem] text-balance lg:max-w-[634px]" {...rise(0.25)}>
            {t.hero.titleLine1} <br className="hidden sm:block" />
            {t.hero.titleLine2}
          </motion.h1>

          <div>
            <motion.p className="t-body max-w-[32.625rem] text-[#fffcf2]" {...rise(0.45)}>
              {t.hero.text}
            </motion.p>
            <motion.div
              className="mt-6 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:gap-[39px] lg:mt-[26px]"
              {...rise(0.6)}
            >
              <a href="#appointment" className="btn btn-white group">
                {t.common.bookAppointment} <Arrow />
              </a>
              <a href="#specialists" className="link-arrow group justify-center text-white">
                {t.common.meetSpecialists} <Arrow />
              </a>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
