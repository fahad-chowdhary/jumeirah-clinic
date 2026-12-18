"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown, Globe } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { format } from "@/i18n/format";

const REGIONS = ["uae", "intl"] as const;
type Region = (typeof REGIONS)[number];

function RegionIcon({ region }: { region: Region }) {
  return region === "uae" ? (
    <Image src="/icons/flag-uae.png" alt="" width={22} height={22} className="size-[22px] rounded-full" />
  ) : (
    <Globe aria-hidden="true" className="size-[22px] text-blue" strokeWidth={1.75} />
  );
}

/** Region selector with flag. Radix gives keyboard support, focus return and outside-click closing. */
export function RegionSelect({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  const [region, setRegion] = useState<Region>("uae");
  const current = t.region[region];
  // How the menu was last used. With a mouse or finger, focus is not handed back to the button when
  // the menu closes (no focus ring after a click); with the keyboard it is, so keyboard users keep
  // their place.
  const usedPointer = useRef(false);

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        aria-label={format(t.region.trigger, { region: current.label })}
        onPointerDown={() => (usedPointer.current = true)}
        onKeyDown={() => (usedPointer.current = false)}
        className={`group flex h-11 shrink-0 items-center gap-1.5 rounded-full pl-2 pr-2 font-body text-base text-black transition-colors hover:bg-black/[0.04] focus-visible:bg-black/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue/50 data-[state=open]:bg-black/[0.05] ${className}`}
      >
        <RegionIcon region={region} />
        <span>{current.short}</span>
        <ChevronDown
          aria-hidden="true"
          className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180"
        />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={10}
          onPointerDown={() => (usedPointer.current = true)}
          onKeyDown={() => (usedPointer.current = false)}
          onCloseAutoFocus={(event) => {
            if (usedPointer.current) event.preventDefault();
          }}
          className="dropdown-pop z-[60] min-w-[16rem] rounded-2xl border border-black/5 bg-white p-1.5 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.35)]"
        >
          <DropdownMenu.Label className="px-3 pb-1 pt-2 text-xs font-medium uppercase tracking-wide text-black/60">
            {t.region.choose}
          </DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={region} onValueChange={(v) => setRegion(v as Region)}>
            {REGIONS.map((value) => {
              const r = t.region[value];
              return (
              <DropdownMenu.RadioItem
                key={value}
                value={value}
                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 outline-none data-[highlighted]:bg-cream"
              >
                <RegionIcon region={value} />
                <span className="flex-1">
                  <span className="block text-[0.95rem] text-black">{r.label}</span>
                  <span className="block text-xs text-black/60">{r.note}</span>
                </span>
                <DropdownMenu.ItemIndicator>
                  <Check aria-hidden="true" className="size-4 text-blue" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
              );
            })}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
