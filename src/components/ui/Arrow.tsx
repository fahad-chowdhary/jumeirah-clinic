import { ArrowRight } from "lucide-react";

/** The "→" used on every button and link. Slides right when its .group parent is hovered. */
export function Arrow({ className = "" }: { className?: string }) {
  return <ArrowRight aria-hidden="true" strokeWidth={2.25} className={`arrow size-[1.05em] shrink-0 ${className}`} />;
}
