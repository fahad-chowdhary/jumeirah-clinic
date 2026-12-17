"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown, Globe } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

const REGIONS = [
  { value: "uae", short: "UAE", label: "United Arab Emirates", note: "Dubai clinics" },
  { value: "intl", short: "Intl", label: "International patients", note: "Travelling to Dubai for care" },
] as const;

type Region = (typeof REGIONS)[number]["value"];

function RegionIcon({ region }: { region: Region }) {
  return region === "uae" ? (
    <Image src="/icons/flag-uae.png" alt="" width={22} height={22} className="size-[22px] rounded-full" />
  ) : (
    <Globe aria-hidden="true" className="size-[22px] text-blue" strokeWidth={1.75} />
  );
}

/** Region selector with flag. Radix gives keyboard support, focus return and outside-click closing. */
export function RegionSelect({ className = "" }: { className?: string }) {
  const [region, setRegion] = useState<Region>("uae");
  const current = REGIONS.find((r) => r.value === region)!;

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        aria-label={`Region: ${current.label}. Change region`}
        className={`group flex h-11 shrink-0 items-center gap-1.5 rounded-full pl-2 pr-2 font-body text-base text-black transition-colors hover:bg-black/[0.04] data-[state=open]:bg-black/[0.05] ${className}`}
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
          className="dropdown-pop z-[60] min-w-[16rem] rounded-2xl border border-black/5 bg-white p-1.5 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.35)]"
        >
          <DropdownMenu.Label className="px-3 pb-1 pt-2 text-xs font-medium uppercase tracking-wide text-black/60">
            Choose your region
          </DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={region} onValueChange={(v) => setRegion(v as Region)}>
            {REGIONS.map((r) => (
              <DropdownMenu.RadioItem
                key={r.value}
                value={r.value}
                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 outline-none data-[highlighted]:bg-cream"
              >
                <RegionIcon region={r.value} />
                <span className="flex-1">
                  <span className="block text-[0.95rem] text-black">{r.label}</span>
                  <span className="block text-xs text-black/60">{r.note}</span>
                </span>
                <DropdownMenu.ItemIndicator>
                  <Check aria-hidden="true" className="size-4 text-blue" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
