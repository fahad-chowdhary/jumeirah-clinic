import Image from "next/image";
import { Arrow } from "@/components/ui/Arrow";
import { Reveal } from "@/components/ui/Reveal";
import { localePath } from "@/i18n/config";
import { format } from "@/i18n/format";
import { getT } from "@/i18n/server";
import { localizeSection } from "@/lib/siteContent";
import { getSection } from "@/server/content";

/** Heading and articles are edited in the dashboard (Website content → Health insights), in both languages. */
export async function Insights() {
  const { locale, t } = await getT();
  const { eyebrow, heading, intro, items } = localizeSection(await getSection("insights"), locale);
  const articleHref = localePath(locale, "/coming-soon?page=article");
  // The layout is designed for three: one featured article and two smaller ones.
  const [featured, ...more] = items.filter((item) => item.visible).slice(0, 3);
  if (!featured) return null;

  return (
    <section id="insights" aria-labelledby="insights-title" className="section-y pt-0">
      <div className="container-x">
        {/* refined: Figma repeats "HOW WE CARE / Care that's centered around you" here, and its
            intro repeats the Welcome text */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <Reveal className="max-w-[34rem]">
            <p className="t-eyebrow text-sand-deep">{eyebrow}</p>
            <h2 id="insights-title" className="t-h2 mt-3">
              {heading}
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="t-body max-w-[31.5rem] text-black/80 lg:mb-1">{intro}</p>
          </Reveal>
        </div>

        <div className={`mt-10 grid gap-[14px] lg:mt-[56px] lg:gap-[15px] ${more.length ? "lg:grid-cols-[minmax(0,609fr)_minmax(0,659fr)]" : ""}`}>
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
                {featured.author && <p className="t-body text-black/70">{format(t.insights.by, { author: featured.author })}</p>}
                <h3 className={`t-h4 max-w-[31.5rem] ${featured.author ? "mt-2.5" : ""}`}>
                  <a href={articleHref} className="after:absolute after:inset-0">
                    {featured.title}
                  </a>
                </h3>
                <span className="link-arrow mt-4 text-sand-deep lg:mt-auto" aria-hidden="true">
                  {t.insights.readMore} <Arrow />
                </span>
              </div>
            </article>
          </Reveal>

          <div className="grid gap-[14px]">
            {more.map((article, i) => (
              <Reveal key={article.id} delay={0.1 + i * 0.08}>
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
                      <a href={articleHref} className="after:absolute after:inset-0">
                        {article.title}
                      </a>
                    </h3>
                    <span className="link-arrow mt-3 text-sand-deep sm:mt-auto" aria-hidden="true">
                      {t.insights.readMore} <Arrow />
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
