import { ArrowRight } from "lucide-react";

/**
 * The "→" used on every button and link. Slides forward when its .group parent is hovered.
 * In Arabic it points left (the reading direction); the hover slide follows the flip.
 */
export function Arrow({ className = "" }: { className?: string }) {
  return <ArrowRight aria-hidden="true" strokeWidth={2.25} className={`arrow size-[1.05em] shrink-0 rtl:-scale-x-100 ${className}`} />;
}
