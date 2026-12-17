import Image from "next/image";
import { Arrow } from "@/components/ui/Arrow";
import { Reveal } from "@/components/ui/Reveal";
import { ARTICLES } from "@/data/content";

export function Insights() {
  const [featured, ...more] = ARTICLES;

  return (
    <section id="insights" aria-labelledby="insights-title" className="section-y pt-0">
      <div className="container-x">
        {/* refined: Figma repeats "HOW WE CARE / Care that's centered around you" here, and its
            intro repeats the Welcome text */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <Reveal className="max-w-[34rem]">
            <p className="t-eyebrow text-sand-deep">Health insights</p>
            <h2 id="insights-title" className="t-h2 mt-3">
              Expert advice for healthier living
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="t-body max-w-[31.5rem] text-black/80 lg:mb-1">
              Practical guidance from our specialists on prevention, fertility and everyday health, to help you make
              informed decisions about your care.
            </p>
          </Reveal>
        </div>

        <div className="mt-10 grid gap-[14px] lg:mt-[56px] lg:grid-cols-[minmax(0,609fr)_minmax(0,659fr)] lg:gap-[15px]">
          <Reveal>
            <article className="group relative flex h-full flex-col gap-3">
              <div className="relative aspect-[609/347] overflow-hidden rounded-lg bg-[#fec7c7]">
                <Image
                  src={featured.image}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 609px, 100vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
              </div>
              <div className="flex flex-1 flex-col rounded-xl bg-cream p-6 lg:px-7 lg:pb-6 lg:pt-6">
                <p className="t-body text-black/70">By {featured.author}</p>
                <h3 className="t-h4 mt-2.5 max-w-[31.5rem]">
                  <a href="/coming-soon?page=article" className="after:absolute after:inset-0">
                    {featured.title}
                  </a>
                </h3>
                <span className="link-arrow mt-4 text-sand-deep lg:mt-auto" aria-hidden="true">
                  Read More <Arrow />
                </span>
              </div>
            </article>
          </Reveal>

          <div className="grid gap-[14px]">
            {more.map((article, i) => (
              <Reveal key={article.title} delay={0.1 + i * 0.08}>
                <article className="group relative grid h-full gap-4 sm:grid-cols-[minmax(0,315fr)_minmax(0,298fr)] sm:gap-[31px]">
                  <div className="relative aspect-[315/257] overflow-hidden rounded-lg bg-[#fec7c7] max-sm:aspect-[16/10]">
                    <Image
                      src={article.image}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 315px, (min-width: 640px) 45vw, 100vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                    />
                  </div>
                  <div className="flex flex-col sm:pb-1 sm:pt-10">
                    <h3 className="t-h4">
                      <a href="/coming-soon?page=article" className="after:absolute after:inset-0">
                        {article.title}
                      </a>
                    </h3>
                    <span className="link-arrow mt-3 text-sand-deep sm:mt-auto" aria-hidden="true">
                      Read More <Arrow />
                    </span>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
