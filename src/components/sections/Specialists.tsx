import Image from "next/image";
import { Arrow } from "@/components/ui/Arrow";
import { Carousel } from "@/components/ui/Carousel";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { localePath } from "@/i18n/config";
import { format } from "@/i18n/format";
import { getT } from "@/i18n/server";
import { localizeSection } from "@/lib/siteContent";
import { getSection } from "@/server/content";

/** Heading and doctor cards are edited in the dashboard (Website content → Specialists), in both languages. */
export async function Specialists() {
  const { locale, t } = await getT();
  const { eyebrow, heading, items } = localizeSection(await getSection("specialists"), locale);
  const doctors = items.filter((item) => item.visible);
  return (
    <section id="specialists" aria-labelledby="specialists-title" className="section-y overflow-hidden pt-0">
      <div className="container-x">
        {/* refined: Figma repeats "HOW WE CARE / Care that's centered around you" here */}
        <SectionHeading
          id="specialists-title"
          align="center"
          eyebrow={eyebrow}
          title={heading}
        />

        <Reveal delay={0.1} className="mt-10 rounded-xl bg-blue px-4 pb-8 pt-4 sm:px-[34px] sm:pt-[34px] lg:mt-10 lg:px-[42px] lg:pb-[35px]">
          <Carousel
            label={t.specialists.carouselLabel}
            slideClassName="w-[85%] sm:w-[calc(50%-8px)] lg:w-[calc((100%-32px)/3)]"
            hideControlsWhenStatic
            controlsClassName="justify-center"
          >
            {doctors.map((doctor) => (
              <article
                key={doctor.id}
                className="group/card h-full rounded-md bg-white p-[9px] pb-5 text-black transition-transform duration-500 ease-out hover:-translate-y-1.5"
              >
                <div className="relative aspect-[366/305] overflow-hidden rounded-[10px] bg-[#e9ddd2]">
                  <Image
                    src={doctor.image}
                    alt={format(t.specialists.portrait, { name: doctor.title })}
                    fill
                    sizes="(min-width: 1024px) 366px, (min-width: 640px) 45vw, 80vw"
                    className="object-cover object-[50%_25%] transition-transform duration-700 ease-out group-hover/card:scale-[1.05]"
                  />
                  {/* Figma hover state: a booking button over the photo */}
                  <a
                    href="#appointment"
                    className="btn btn-sand group absolute bottom-4 left-1/2 -translate-x-1/2 opacity-0 transition-[opacity,transform] duration-300 focus-visible:opacity-100 group-hover/card:opacity-100 max-lg:hidden"
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    {t.common.bookAppointment} <Arrow />
                  </a>
                </div>
                <h3 className="t-h4 mt-[30px]">{doctor.title}</h3>
                <p className="t-body mt-2 text-black/70">{doctor.text}</p>
              </article>
            ))}
          </Carousel>

          <div className="mt-8 flex justify-center lg:mt-9">
            <a href={localePath(locale, "/coming-soon?page=specialists")} className="btn btn-sand group w-full sm:w-[271px]">
              {t.common.meetSpecialists} <Arrow />
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
