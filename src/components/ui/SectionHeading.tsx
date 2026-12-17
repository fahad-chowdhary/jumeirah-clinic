import { Reveal } from "./Reveal";

type SectionHeadingProps = {
  eyebrow: string;
  title: React.ReactNode;
  id?: string;
  align?: "left" | "center";
  tone?: "dark" | "light";
  className?: string;
};

export function SectionHeading({ eyebrow, title, id, align = "left", tone = "dark", className = "" }: SectionHeadingProps) {
  const center = align === "center";
  return (
    <Reveal className={`${center ? "mx-auto text-center" : ""} max-w-[34rem] ${className}`}>
      <p className={`t-eyebrow ${tone === "light" ? "text-cream" : "text-sand-deep"}`}>{eyebrow}</p>
      <h2 id={id} className={`t-h2 mt-3 ${tone === "light" ? "text-white" : "text-black"}`}>
        {title}
      </h2>
    </Reveal>
  );
}
