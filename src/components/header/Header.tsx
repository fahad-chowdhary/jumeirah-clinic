"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Download, Phone, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Arrow } from "@/components/ui/Arrow";
import { CONTACT, NAV_LINKS } from "@/data/content";
import { RegionSelect } from "./RegionSelect";
import { SearchBox } from "./SearchBox";

function MenuIcon() {
  return (
    <span aria-hidden="true" className="flex w-5 flex-col gap-[5px]">
      <span className="h-[1.5px] w-full rounded bg-black" />
      <span className="h-[1.5px] w-full rounded bg-black" />
      <span className="h-[1.5px] w-full rounded bg-black" />
    </span>
  );
}

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[padding] duration-300 ease-out ${
        scrolled ? "pt-2 sm:pt-3" : "pt-3 sm:pt-5 lg:pt-10"
      }`}
    >
      <div className="container-x">
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border border-white bg-white px-3 transition-[height,box-shadow] duration-300 ease-out sm:px-5 lg:px-[34px] ${
            scrolled
              ? "h-16 shadow-[0_12px_32px_-18px_rgba(0,0,0,0.4)] lg:h-[76px]"
              : "h-[72px] lg:h-24"
          }`}
        >
          <a href="#top" className="shrink-0 rounded-md" aria-label="Jumeirah American Clinic, back to top">
            <Image
              src="/icons/logo-dark.svg"
              alt="Jumeirah American Clinic, Quality Care and Innovation Redefined"
              width={287}
              height={61}
              preload
              className={`h-auto transition-[width] duration-300 ${
                scrolled ? "w-[150px] sm:w-[200px] lg:w-[240px]" : "w-[160px] sm:w-[220px] lg:w-[287px]"
              }`}
            />
          </a>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Region selector and search: in the bar on desktop, inside the menu panel on smaller screens */}
            <div className="hidden h-[50px] w-[355px] items-center rounded-full border border-black pl-3 transition-[border-color,box-shadow] has-[input:focus]:border-blue has-[input:focus]:shadow-[0_0_0_3px_rgb(74_115_150/0.18)] lg:flex">
              <RegionSelect />
              <span aria-hidden="true" className="mx-1.5 h-8 w-px bg-black" />
              <SearchBox className="h-full flex-1" inputClassName="pl-8" />
            </div>

            <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
              <Dialog.Trigger
                aria-label="Open menu"
                className="grid size-12 shrink-0 place-items-center rounded-full border border-black transition-colors hover:bg-cream data-[state=open]:bg-cream lg:size-[55px]"
              >
                <MenuIcon />
              </Dialog.Trigger>
              <MenuPanel onNavigate={() => setMenuOpen(false)} />
            </Dialog.Root>

            <a href="#contact" className="btn btn-sand group hidden w-[168px] sm:inline-flex">
              Contact us
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}

function MenuPanel({ onNavigate }: { onNavigate: () => void }) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="overlay-fade fixed inset-0 z-[70] bg-black/40 backdrop-blur-[2px]" />
      <Dialog.Content
        aria-describedby={undefined}
        className="sheet-slide fixed inset-y-0 right-0 z-[80] flex w-full max-w-[26rem] flex-col overflow-y-auto bg-white px-6 pb-8 pt-5 shadow-2xl sm:px-8"
      >
        <div className="flex items-center justify-between">
          <Dialog.Title className="t-eyebrow text-sand-deep">Menu</Dialog.Title>
          <Dialog.Close
            aria-label="Close menu"
            className="grid size-12 place-items-center rounded-full border border-black transition-colors hover:bg-cream"
          >
            <X aria-hidden="true" className="size-5" />
          </Dialog.Close>
        </div>

        {/* On phones and tablets the region and search move here from the header bar */}
        <div className="mt-6 flex h-[50px] items-center rounded-full border border-black pl-2 transition-[border-color,box-shadow] has-[input:focus]:border-blue has-[input:focus]:shadow-[0_0_0_3px_rgb(74_115_150/0.18)] lg:hidden">
          <RegionSelect />
          <span aria-hidden="true" className="mx-1 h-8 w-px bg-black" />
          <SearchBox className="h-full flex-1" onNavigate={onNavigate} />
        </div>

        <nav aria-label="Main" className="mt-6">
          <ul className="divide-y divide-black/10 border-y border-black/10">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={onNavigate}
                  className="group flex min-h-14 items-center justify-between py-3 font-heading text-[1.375rem] font-medium text-black transition-colors hover:text-blue"
                >
                  {link.label}
                  <Arrow className="text-sand-deep" />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-auto space-y-3 pt-8">
          <a href="#appointment" onClick={onNavigate} className="btn btn-sand group w-full">
            Book an Appointment <Arrow />
          </a>
          <div className="grid grid-cols-2 gap-3">
            <a
              href={CONTACT.phoneHref}
              className="flex min-h-12 items-center justify-center gap-2 rounded-full border border-black/15 font-medium hover:bg-cream"
            >
              <Phone aria-hidden="true" className="size-4" /> {CONTACT.phoneDisplay}
            </a>
            <a
              href={CONTACT.brochureHref}
              download
              className="flex min-h-12 items-center justify-center gap-2 rounded-full border border-black/15 font-medium hover:bg-cream"
            >
              <Download aria-hidden="true" className="size-4" /> Brochure
            </a>
          </div>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  );
}
