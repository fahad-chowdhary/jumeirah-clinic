import Image from "next/image";
import { Arrow } from "@/components/ui/Arrow";
import { CountUp } from "@/components/ui/CountUp";
import { Reveal } from "@/components/ui/Reveal";
import { STATS } from "@/data/content";
import { VideoModal } from "./VideoModal";

/*
 * Figma: four statistic cards stepping in from the left, all ending at the same right edge.
 * Offsets and widths below are the Figma values (card left edge, width) inside a 516 px column.
 */
const STAT_STYLES = [
  { tone: "bg-blue text-white", offset: "lg:ml-[150px]", pattern: true },
  { tone: "bg-cream text-black", offset: "lg:ml-0", pattern: false },
  { tone: "bg-sand-deep text-white", offset: "lg:ml-[72px]", pattern: true },
  { tone: "bg-cream text-black", offset: "lg:ml-[128px]", pattern: false },
] as const;

export function Welcome() {
  return (
    <section id="welcome" aria-labelledby="welcome-title" className="section-y">
      <div className="container-x grid gap-12 lg:grid-cols-[minmax(0,516fr)_minmax(0,678fr)] lg:items-center lg:gap-[74px]">
        {/* Statistics: 2 x 2 grid on phones and tablets, stepped stack on desktop */}
        <ul className="order-2 grid grid-cols-2 gap-3 sm:gap-4 lg:order-1 lg:flex lg:flex-col lg:gap-0" aria-label="JAC in numbers">
          {STATS.map((stat, i) => {
            const style = STAT_STYLES[i];
            return (
              <li key={stat.label} className={style.offset}>
                <Reveal
                  delay={i * 0.1}
                  y={20}
                  className={`relative flex h-full min-h-[8.5rem] flex-col justify-center overflow-hidden rounded-[10px] px-5 py-6 lg:h-[143px] lg:rounded-r-none lg:px-[22px] ${style.tone} ${
                    i % 2 === 1 ? "lg:pl-6" : ""
                  }`}
                >
                  {style.pattern && (
                    <Image
                      src="/icons/pattern-arc.svg"
                      alt=""
                      width={151}
                      height={181}
                      className="pointer-events-none absolute -right-[110px] top-1/2 h-[180px] w-auto -translate-y-1/2 opacity-40 sm:-right-[75px] sm:opacity-90"
                    />
                  )}
                  <p className="relative font-heading text-[2.25rem] font-bold leading-none lg:text-[2.8125rem]">
                    <CountUp to={stat.value} pad={stat.pad} suffix={stat.suffix} />
                  </p>
                  <p className="relative mt-2 font-body text-[1.0625rem] font-medium leading-snug lg:text-[1.27rem]">
                    {stat.label}
                  </p>
                </Reveal>
              </li>
            );
          })}
        </ul>

        <div className="order-1 lg:order-2">
          <Reveal>
            <p className="t-eyebrow text-sand-deep">Welcome to JAC</p>
            <h2 id="welcome-title" className="t-h2 mt-3 max-w-[33.625rem]">
              Healthcare designed around you, with expertise you can trust.
            </h2>
          </Reveal>

          <Reveal delay={0.1} className="mt-8 lg:mt-[35px]">
            <VideoModal />
          </Reveal>

          <Reveal delay={0.15} className="mt-8 lg:mt-[35px]">
            <p className="t-body max-w-[40.2rem] text-black/80">
              At Jumeirah American Clinic, we combine specialists, advanced technology, and personalized care. We
              support your health at every life stage.
            </p>
            <a href="#how-we-care" className="btn btn-sand group mt-5 w-full sm:w-auto">
              Discover JAC <Arrow />
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
