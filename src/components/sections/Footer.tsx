import { Download, Phone } from "lucide-react";
import { cacheLife } from "next/cache";
import Image from "next/image";
import { ServiceLink } from "@/components/ui/ServiceLink";
import { CONTACT, SERVICE_SLUGS } from "@/data/content";
import { brochureHref, type Locale, localePath } from "@/i18n/config";
import { format } from "@/i18n/format";
import { getT } from "@/i18n/server";
import { SubscribeForm } from "./SubscribeForm";

const quickLinks = (locale: Locale) =>
  [
    { key: "whoWeAre", href: "#welcome" },
    { key: "leadership", href: localePath(locale, "/coming-soon?page=leadership") },
    { key: "specialists", href: "#specialists" },
    { key: "insurance", href: localePath(locale, "/coming-soon?page=insurance") },
    { key: "blog", href: "#insights" },
  ] as const;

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
  const { locale, t } = await getT();
  return (
    <footer id="contact" aria-label={t.footer.label} className="pb-6 lg:pb-[41px]">
      <div className="container-x">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16 [&>*]:min-w-0">
          <div>
            <h2 className="font-heading text-[1.625rem] font-medium leading-tight lg:text-[1.875rem]">{t.footer.stayConnected}</h2>
            <SubscribeForm />
            <div className="mt-6 flex flex-col gap-3 whitespace-nowrap font-body text-[1.25rem] font-medium sm:flex-row sm:items-center sm:gap-5 lg:mt-[30px] lg:text-[1.325rem]">
              <a href={CONTACT.phoneHref} className="group inline-flex min-h-11 items-center gap-2 hover:text-blue">
                <Phone aria-hidden="true" className="size-6 fill-current stroke-none" />
                <span>
                  <span className="sr-only">{t.footer.callUsOn} </span>
                  <span dir="ltr">{CONTACT.phoneDisplay}</span>
                </span>
              </a>
              <span aria-hidden="true" className="hidden h-8 w-px bg-black sm:block" />
              <a href={brochureHref(locale)} download className="group inline-flex min-h-11 items-center gap-2 hover:text-blue">
                <Download aria-hidden="true" className="size-6 transition-transform group-hover:translate-y-0.5" strokeWidth={2.5} />
                {t.footer.downloadBrochure}
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-[auto_auto_minmax(0,17.5rem)] sm:gap-x-12 lg:gap-x-[79px]">
            <nav aria-labelledby="footer-quick-links">
              <h2 id="footer-quick-links" className={heading}>
                {t.footer.quickLinks}
              </h2>
              <ul className="mt-5 grid gap-1 lg:mt-[29px] lg:gap-[14px]">
                {quickLinks(locale).map((l) => (
                  <li key={l.key}>
                    <a href={l.href} className={link}>
                      {t.footer.quick[l.key]}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <nav id="footer-services" aria-labelledby="footer-services-title">
              <h2 id="footer-services-title" className={heading}>
                {t.footer.services}
              </h2>
              <ul className="mt-5 grid gap-1 lg:mt-[29px] lg:gap-[14px]">
                {SERVICE_SLUGS.map((slug) => (
                  <li key={slug}>
                    <ServiceLink service={slug} className={link}>
                      {t.services.items[slug].title}
                    </ServiceLink>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="col-span-2 sm:col-span-1">
              <h2 className={heading}>{t.footer.branches}</h2>
              <ul className="mt-5 grid gap-3 lg:mt-[29px]">
                {t.branches.map((line) => (
                  <li key={line.title} className="font-body text-[1.0625rem] leading-snug lg:text-lg">
                    <p className="font-semibold">{line.title}</p>
                    <p>{line.text}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="on-dark mt-14 rounded-[30px] bg-blue px-6 py-7 text-white sm:px-[37px] lg:mt-[77px] lg:py-[21px]">
          <div className="flex flex-col gap-5 border-b border-[#ccc]/70 pb-6 md:flex-row md:items-center md:justify-between lg:pb-4">
            <Image src="/icons/logo-light.svg" alt={t.footer.logoAlt} width={287} height={61} className="h-auto w-[220px] sm:w-[287px]" />
            <p className="font-body text-base sm:text-lg">
              {t.footer.mohLicence} <span className="whitespace-nowrap" dir="ltr">{CONTACT.mohLicence}</span>
              <span aria-hidden="true" className="mx-2.5">
                |
              </span>
              <a href={localePath(locale, "/coming-soon?page=privacy")} className="underline-offset-4 hover:underline">
                {t.common.privacyPolicy}
              </a>
            </p>
          </div>
          <div className="flex flex-col gap-3 pt-4 md:flex-row md:items-center md:justify-between">
            <ul className="flex gap-1" aria-label={t.footer.social}>
              {SOCIAL.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center px-2 font-body font-medium first:ps-0 hover:underline hover:underline-offset-4 md:min-h-0"
                  >
                    {s.label}
                    <span className="sr-only"> {t.common.opensNewTab}</span>
                  </a>
                </li>
              ))}
            </ul>
            {/* refined: "Copyright 2025. Jumeriah American Clinic" -> correct spelling, current year */}
            <p className="font-body font-medium">{format(t.footer.rights, { year }, locale)}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
