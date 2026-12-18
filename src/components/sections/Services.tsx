import Image from "next/image";
import { Arrow } from "@/components/ui/Arrow";
import { Carousel } from "@/components/ui/Carousel";
import { Reveal } from "@/components/ui/Reveal";
import { ServiceLink } from "@/components/ui/ServiceLink";
import type { ServiceSlug } from "@/data/content";
import { format } from "@/i18n/format";
import { getT } from "@/i18n/server";
import { localizeSection } from "@/lib/siteContent";
import { getSection } from "@/server/content";

/** Heading and cards are edited in the dashboard (Website content → Services), in both languages. */
export async function Services() {
  const { locale, t } = await getT();
  const { eyebrow, heading, items } = localizeSection(await getSection("services"), locale);
  const services = items.filter((item) => item.visible);
  return (
    <section
      id="services"
      aria-labelledby="services-title"
      className="on-dark overflow-hidden bg-blue py-16 text-white lg:pb-[70px] lg:pt-[70px]"
    >
      <div className="container-x">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <Reveal className="max-w-[34rem]">
            <p className="t-eyebrow text-cream">{eyebrow}</p>
            <h2 id="services-title" className="t-h2 mt-3 text-white">
              {heading}
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="sm:mb-3">
            <a href="#footer-services" className="btn btn-white group w-full sm:w-[235px]">
              {t.services.exploreAll} <Arrow />
            </a>
          </Reveal>
        </div>

        <Reveal delay={0.15} className="mt-10 lg:mt-[50px]">
          <Carousel label={t.services.carouselLabel} slideClassName="w-[85%] sm:w-[367px]">
            {services.map((service) => (
              <article
                key={service.id}
                className="group/card flex h-full flex-col gap-[13px] rounded-[10px] bg-cream p-[13px] text-black transition-transform duration-500 ease-out hover:-translate-y-1.5"
              >
                <div className="relative aspect-[341/225] overflow-hidden rounded-[10px] bg-[#f5e0e0]">
                  <Image
                    src={service.image}
                    alt=""
                    fill
                    sizes="(min-width: 640px) 341px, 80vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover/card:scale-[1.06]"
                  />
                </div>
                <div className="flex flex-1 flex-col items-center rounded-[10px] bg-white px-3 pb-[21px] pt-[22px] text-center">
                  <h3 className="t-h3">{service.title}</h3>
                  <p className="t-small mt-[13px] max-w-[20.75rem] font-medium text-black/80">{service.text}</p>
                  <div className="mt-auto pt-6">
                    <ServiceLink
                    service={service.slug as ServiceSlug}
                    className="btn btn-sand group w-[195px]"
                    aria-label={format(t.services.viewDetailsLabel, { service: service.title })}
                  >
                    {t.services.viewDetails} <Arrow />
                  </ServiceLink>
                  </div>
                </div>
              </article>
            ))}
          </Carousel>
        </Reveal>
      </div>
    </section>
  );
}
