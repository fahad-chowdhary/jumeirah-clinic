"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Download, Phone, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Arrow } from "@/components/ui/Arrow";
import { CONTACT, NAV_LINKS } from "@/data/content";
import { useI18n } from "@/i18n/client";
import { brochureHref, type Locale, LOCALE_COOKIE } from "@/i18n/config";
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

/**
 * Link to the same page in the other language. It remembers the choice (the proxy reads the cookie
 * when someone opens "/") and keeps the section the visitor is looking at.
 */
/**
 * Language switch: both languages side by side, the current one under a filled thumb. Choosing
 * the other one slides the thumb across, remembers the choice (cookie, read by src/proxy.ts) and
 * opens the same place on the other language's page.
 */
const LANGUAGE_OPTIONS = [
  { value: "en", label: "EN", name: "English" },
  { value: "ar", label: "عربي", name: "العربية" },
] as const;

function LanguageSwitch() {
  const { locale, t } = useI18n();
  // Moves the thumb straight away, while the other page loads.
  const [shown, setShown] = useState<Locale>(locale);
  const index = LANGUAGE_OPTIONS.findIndex((o) => o.value === shown);

  return (
    <nav aria-label={t.language.groupLabel} className="shrink-0">
      <div className="relative h-12 rounded-full border border-black/15 bg-white p-1 font-body text-sm min-[400px]:text-[0.9375rem] font-semibold lg:h-[55px]">
        <span
          aria-hidden="true"
          className={`absolute inset-y-1 start-1 w-[calc(50%-0.25rem)] rounded-full bg-sand-deep shadow-[0_6px_14px_-6px_rgba(139,107,82,0.8)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            index === 1 ? "translate-x-full rtl:-translate-x-full" : ""
          }`}
        />
        <ul className="relative grid h-full grid-cols-2">
          {LANGUAGE_OPTIONS.map((option) => {
            const current = option.value === locale;
            return (
              <li key={option.value} className="relative z-10 flex">
                <a
                  href={`/${option.value}`}
                  hrefLang={option.value}
                  lang={option.value}
                  aria-current={current ? "page" : undefined}
                  title={current ? undefined : t.language.switchLabel}
                  onClick={(event) => {
                    if (current) {
                      event.preventDefault();
                      return;
                    }
                    document.cookie = `${LOCALE_COOKIE}=${option.value}; path=/; max-age=31536000; samesite=lax`;
                    event.currentTarget.href = `/${option.value}${window.location.hash}`;
                    setShown(option.value);
                  }}
                  className={`grid min-w-9 place-items-center rounded-full px-1.5 transition-colors duration-300 min-[400px]:min-w-11 min-[400px]:px-3 sm:min-w-14 ${
                    option.value === shown
                      ? "cursor-default text-white"
                      : "text-black/65 hover:text-black"
                  }`}
                >
                  <span className="sr-only">{option.name}</span>
                  <span aria-hidden="true">{option.label}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}

export function Header() {
  const { t } = useI18n();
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
          <a
            href="#top"
            className="shrink-0 rounded-md"
            aria-label={t.header.logoLink}
          >
            <Image
              src="/icons/logo-dark.svg"
              alt={t.header.logoAlt}
              width={287}
              height={61}
              preload
              className={`h-auto transition-[width] duration-300 ${
                scrolled
                  ? "w-[clamp(104px,calc(100vw-216px),150px)] sm:w-[200px] lg:w-[240px]"
                  : "w-[clamp(104px,calc(100vw-216px),160px)] sm:w-[220px] lg:w-[287px]"
              }`}
            />
          </a>

          <div className="flex items-center gap-1.5 min-[400px]:gap-2 sm:gap-3">
            {/* Region selector and search: in the bar on desktop, inside the menu panel on smaller screens */}
            <div className="hidden h-[50px] w-[355px] items-center rounded-full border border-black ps-3 transition-[border-color,box-shadow] has-[input:focus]:border-blue has-[input:focus]:shadow-[0_0_0_3px_rgb(74_115_150/0.18)] lg:flex">
              <RegionSelect />
              <span aria-hidden="true" className="mx-1.5 h-8 w-px bg-black" />
              <SearchBox className="h-full flex-1" inputClassName="ps-8" />
            </div>

            <LanguageSwitch />
            <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
              <Dialog.Trigger
                aria-label={t.header.openMenu}
                className="grid size-12 shrink-0 place-items-center rounded-full border border-black transition-colors hover:bg-cream data-[state=open]:bg-cream lg:size-[55px]"
              >
                <MenuIcon />
              </Dialog.Trigger>
              <MenuPanel onNavigate={() => setMenuOpen(false)} />
            </Dialog.Root>

            <a
              href="#contact"
              className="btn btn-sand group hidden w-[168px] sm:inline-flex"
            >
              {t.header.contactUs}
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}

function MenuPanel({ onNavigate }: { onNavigate: () => void }) {
  const { locale, t } = useI18n();
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="overlay-fade fixed inset-0 z-[70] bg-black/40 backdrop-blur-[2px]" />
      <Dialog.Content
        aria-describedby={undefined}
        className="sheet-slide fixed inset-y-0 end-0 z-[80] flex w-full max-w-[26rem] flex-col overflow-y-auto bg-white px-6 pb-8 pt-5 shadow-2xl sm:px-8"
      >
        <div className="flex items-center justify-between">
          <Dialog.Title className="t-eyebrow text-sand-deep">
            {t.header.menu}
          </Dialog.Title>
          <Dialog.Close
            aria-label={t.header.closeMenu}
            className="grid size-12 place-items-center rounded-full border border-black transition-colors hover:bg-cream"
          >
            <X aria-hidden="true" className="size-5" />
          </Dialog.Close>
        </div>

        {/* On phones and tablets the region and search move here from the header bar */}
        <div className="mt-6 flex h-[50px] items-center rounded-full border border-black ps-2 transition-[border-color,box-shadow] has-[input:focus]:border-blue has-[input:focus]:shadow-[0_0_0_3px_rgb(74_115_150/0.18)] lg:hidden">
          <RegionSelect />
          <span aria-hidden="true" className="mx-1 h-8 w-px bg-black" />
          <SearchBox className="h-full flex-1" onNavigate={onNavigate} />
        </div>

        <nav aria-label={t.header.mainNav} className="mt-6">
          <ul className="divide-y divide-black/10 border-y border-black/10">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={onNavigate}
                  className="group flex min-h-14 items-center justify-between py-3 font-heading text-[1.375rem] font-medium text-black transition-colors hover:text-blue"
                >
                  {t.nav[link.key]}
                  <Arrow className="text-sand-deep" />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-auto space-y-3 pt-8">
          <a
            href="#appointment"
            onClick={onNavigate}
            className="btn btn-sand group w-full"
          >
            {t.common.bookAppointment} <Arrow />
          </a>
          <div className="grid grid-cols-2 gap-3">
            <a
              href={CONTACT.phoneHref}
              className="flex min-h-12 items-center justify-center gap-2 rounded-full border border-black/15 font-medium hover:bg-cream"
            >
              <Phone aria-hidden="true" className="size-4" />{" "}
              <span dir="ltr">{CONTACT.phoneDisplay}</span>
            </a>
            <a
              href={brochureHref(locale)}
              download
              className="flex min-h-12 items-center justify-center gap-2 rounded-full border border-black/15 font-medium hover:bg-cream"
            >
              <Download aria-hidden="true" className="size-4" />{" "}
              {t.header.brochure}
            </a>
          </div>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  );
}
