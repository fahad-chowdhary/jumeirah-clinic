"use client";

import { motion } from "motion/react";
import Image from "next/image";
import { Arrow } from "@/components/ui/Arrow";

const ease = [0.22, 1, 0.36, 1] as const;
const rise = (delay: number) => ({
  initial: { opacity: 0, y: 32 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.9, ease, delay },
});

export function Hero() {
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
          alt="A woman resting with her eyes closed in a calm, sunlit clinic lounge"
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
            A more personal approach <br className="hidden sm:block" />
            to your health.
          </motion.h1>

          <div>
            <motion.p className="t-body max-w-[32.625rem] text-[#fffcf2]" {...rise(0.45)}>
              Thoughtful care, experienced specialists and advanced medical expertise—brought together around your
              individual needs, goals and wellbeing.
            </motion.p>
            <motion.div
              className="mt-6 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:gap-[39px] lg:mt-[26px]"
              {...rise(0.6)}
            >
              <a href="#appointment" className="btn btn-white group">
                Book an Appointment <Arrow />
              </a>
              <a href="#specialists" className="link-arrow group justify-center text-white">
                Meet Our Specialists <Arrow />
              </a>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
