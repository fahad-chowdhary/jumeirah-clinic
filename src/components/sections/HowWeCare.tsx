import Image from "next/image";
import { Arrow } from "@/components/ui/Arrow";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { CareSteps } from "./care/CareSteps";
import { ChipMarquee } from "./care/ChipMarquee";
import { DateSelector } from "./care/DateSelector";

const card = "h-full overflow-hidden rounded-[10px] bg-cream transition-shadow duration-300 hover:shadow-[0_18px_40px_-28px_rgba(0,0,0,0.45)]";

export function HowWeCare() {
  return (
    <section id="how-we-care" aria-labelledby="care-title" className="section-y">
      <div className="container-x">
        <SectionHeading id="care-title" align="center" eyebrow="How we care" title="Care that’s centered around you" />

        {/* Figma: 3 columns of 414 px with 13 px gaps; the feature card spans both rows */}
        <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-[13px] md:grid-cols-[repeat(2,minmax(0,1fr))] lg:mt-[54px] lg:grid-cols-[repeat(3,minmax(0,1fr))] lg:grid-rows-[255px_255px]">
          <Reveal className="md:row-span-2">
            <article className="relative flex h-full flex-col items-center overflow-hidden rounded-[10px] bg-[linear-gradient(180deg,var(--color-sand-soft)_0%,rgb(187_160_139/0)_72%)] px-6 pb-8 text-center lg:pb-[23px]">
              <div className="relative -mx-6 w-[calc(100%+1rem)] max-w-[428px]">
                <Image
                  src="/images/care-feature-cutout.webp"
                  alt="A smiling patient and a doctor in conversation, labelled Personalized care and At your pace"
                  width={856}
                  height={570}
                  sizes="(min-width: 1024px) 428px, (min-width: 768px) 50vw, 100vw"
                  className="h-auto w-full transition-transform duration-700 ease-out hover:scale-[1.03]"
                />
              </div>
              <h3 className="mt-1 max-w-[19.7rem] font-heading text-[1.75rem] font-bold leading-none lg:-mt-3 lg:text-[2rem]">
                Your health. Your needs. Your journey.
              </h3>
              <p className="t-small mt-4 max-w-[20.75rem] text-black/80">
                We take the time to understand you, listen to your concerns, and create care around what matters most.
              </p>
              <a href="#appointment" className="btn btn-sand group mt-5 w-full max-w-[271px] lg:mt-[17px]">
                Book an Appointment <Arrow />
              </a>
            </article>
          </Reveal>

          <Reveal delay={0.08}>
            <article className={`${card} p-[30px] lg:pt-[25px]`} aria-label="Three steps to your care">
              <CareSteps />
            </article>
          </Reveal>

          <Reveal delay={0.16}>
            <article className={`${card} flex flex-col p-[30px] pb-6`}>
              <h3 className="t-h4">A plan built around you.</h3>
              <p className="t-body mt-2.5 max-w-[19rem] text-black/70">Your care is tailored to your health and goals.</p>
              <div className="mt-auto pt-5">
                <ChipMarquee />
              </div>
            </article>
          </Reveal>

          <Reveal delay={0.08}>
            <article className={`${card} p-[30px] pb-0`}>
              <h3 className="t-h4">Care that suits you.</h3>
              <p className="t-body mt-2.5 text-black/70">
                We simplify accessing care, from choosing a specialist to finding an appointment.
              </p>
              <div className="mt-5">
                <DateSelector />
              </div>
            </article>
          </Reveal>

          <Reveal delay={0.16}>
            <article className={`${card} relative flex flex-col items-center justify-center px-[30px] py-10 text-center`}>
              <Image
                src="/icons/pattern-large.svg"
                alt=""
                width={491}
                height={481}
                aria-hidden="true"
                className="pointer-events-none absolute -left-[42px] -top-[113px] w-[491px] max-w-none"
              />
              <Image src="/icons/logo-mark-blue.svg" alt="" width={62} height={61} className="relative" />
              <h3 className="relative mt-6 font-heading text-2xl font-bold leading-none">Expertise, working together.</h3>
              <p className="t-body relative mt-3 max-w-[22rem]">
                Our approach combines medical expertise for connected, comprehensive care.
              </p>
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
