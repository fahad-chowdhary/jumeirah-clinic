import { Download, Phone } from "lucide-react";
import { cacheLife } from "next/cache";
import Image from "next/image";
import { ServiceLink } from "@/components/ui/ServiceLink";
import { BRANCHES, CONTACT, SERVICES } from "@/data/content";
import { SubscribeForm } from "./SubscribeForm";

const QUICK_LINKS = [
  { label: "Who We Are", href: "#welcome" },
  { label: "Leadership", href: "/coming-soon?page=leadership" },
  { label: "Specialists", href: "#specialists" },
  { label: "Insurance", href: "/coming-soon?page=insurance" },
  { label: "Blog", href: "#insights" },
];

const SOCIAL = [
  { label: "LinkedIn", href: "https://www.linkedin.com/" },
  { label: "Facebook", href: "https://www.facebook.com/" },
  { label: "Instagram", href: "https://www.instagram.com/" },
];

const heading = "font-heading text-xl font-medium leading-none";
const link = "inline-flex min-h-11 items-center font-body text-[1.0625rem] text-black transition-colors hover:text-blue lg:min-h-0 lg:text-lg";

/** The year is cached for a day, so the page stays static and the year still turns over on 1 January. */
async function getCurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export async function Footer() {
  const year = await getCurrentYear();
  return (
    <footer id="contact" aria-label="Contact and site links" className="pb-6 lg:pb-[41px]">
      <div className="container-x">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16">
          <div>
            <h2 className="font-heading text-[1.625rem] font-medium leading-tight lg:text-[1.875rem]">Stay connected with JAC</h2>
            <SubscribeForm />
            <div className="mt-6 flex flex-col gap-3 whitespace-nowrap font-body text-[1.25rem] font-medium sm:flex-row sm:items-center sm:gap-5 lg:mt-[30px] lg:text-[1.325rem]">
              <a href={CONTACT.phoneHref} className="group inline-flex min-h-11 items-center gap-2 hover:text-blue">
                <Phone aria-hidden="true" className="size-6 fill-current stroke-none" />
                <span>
                  <span className="sr-only">Call us on </span>
                  {CONTACT.phoneDisplay}
                </span>
              </a>
              <span aria-hidden="true" className="hidden h-8 w-px bg-black sm:block" />
              <a href={CONTACT.brochureHref} download className="group inline-flex min-h-11 items-center gap-2 hover:text-blue">
                <Download aria-hidden="true" className="size-6 transition-transform group-hover:translate-y-0.5" strokeWidth={2.5} />
                Download Brochure
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-[auto_auto_minmax(0,17.5rem)] sm:gap-x-12 lg:gap-x-[79px]">
            <nav aria-labelledby="footer-quick-links">
              <h2 id="footer-quick-links" className={heading}>
                Quick Links
              </h2>
              <ul className="mt-5 grid gap-1 lg:mt-[29px] lg:gap-[14px]">
                {QUICK_LINKS.map((l) => (
                  <li key={l.label}>
                    <a href={l.href} className={link}>
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <nav id="footer-services" aria-labelledby="footer-services-title">
              <h2 id="footer-services-title" className={heading}>
                Services
              </h2>
              <ul className="mt-5 grid gap-1 lg:mt-[29px] lg:gap-[14px]">
                {SERVICES.map((s) => (
                  <li key={s.slug}>
                    <ServiceLink service={s.slug} className={link}>
                      {s.title}
                    </ServiceLink>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="col-span-2 sm:col-span-1">
              <h2 className={heading}>Branches</h2>
              {/* refined: Figma interleaves the two branches' address lines; each branch now keeps its own */}
              <ul className="mt-5 grid gap-4 lg:mt-[29px]">
                {BRANCHES.map((b) => (
                  <li key={b.value} className="font-body text-[1.0625rem] leading-snug lg:text-lg">
                    <p className="font-semibold">{b.name}</p>
                    <address className="not-italic">{b.address}</address>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="on-dark mt-14 rounded-[30px] bg-blue px-6 py-7 text-white sm:px-[37px] lg:mt-[77px] lg:py-[21px]">
          <div className="flex flex-col gap-5 border-b border-[#ccc]/70 pb-6 md:flex-row md:items-center md:justify-between lg:pb-4">
            <Image src="/icons/logo-light.svg" alt="Jumeirah American Clinic" width={287} height={61} className="h-auto w-[220px] sm:w-[287px]" />
            <p className="font-body text-base sm:text-lg">
              MOH License No: <span className="whitespace-nowrap">{CONTACT.mohLicence}</span>
              <span aria-hidden="true" className="mx-2.5">
                |
              </span>
              <a href="/coming-soon?page=privacy" className="underline-offset-4 hover:underline">
                Privacy Policy
              </a>
            </p>
          </div>
          <div className="flex flex-col gap-3 pt-4 md:flex-row md:items-center md:justify-between">
            <ul className="flex gap-1" aria-label="Social media">
              {SOCIAL.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center px-2 font-body font-medium first:pl-0 hover:underline hover:underline-offset-4 md:min-h-0"
                  >
                    {s.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
            {/* refined: "Copyright 2025. Jumeriah American Clinic" -> correct spelling, current year */}
            <p className="font-body font-medium">© {year} Jumeirah American Clinic. All rights reserved.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
