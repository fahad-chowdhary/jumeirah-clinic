"use client";

import { MotionConfig } from "motion/react";

/** reducedMotion="user": Motion drops transform animations when the OS asks for reduced motion. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
