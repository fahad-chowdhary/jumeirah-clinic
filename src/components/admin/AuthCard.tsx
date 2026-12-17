import Image from "next/image";
import hero from "../../../public/images/hero.webp";

/**
 * Layout shared by the sign-in, forgot-password and set-password pages: the clinic photo on the
 * left (large screens), the form on the right.
 */
export function AuthCard({ title, intro, children }: { title: string; intro: React.ReactNode; children: React.ReactNode }) {
  return (
    <main id="main" className="grid min-h-dvh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <div className="relative hidden overflow-hidden bg-sand-deeper lg:block">
        <Image src={hero} alt="" fill priority sizes="50vw" placeholder="blur" className="object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/10" />
        <div className="on-dark absolute inset-x-0 bottom-0 p-12 text-white">
          <Image src="/icons/logo-light.svg" alt="" width={190} height={40} className="h-auto w-[190px]" />
          <p className="mt-8 max-w-md font-heading text-[2.125rem] font-medium leading-[1.08] tracking-[-0.01em]">
            Every request answered, every follow-up on time.
          </p>
          <p className="mt-3 max-w-md text-white/80">The care team&rsquo;s dashboard for appointment requests from the website.</p>
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-[25rem]">
          <Image src="/icons/logo-dark.svg" alt="Jumeirah American Clinic" width={180} height={38} className="h-auto w-[180px] lg:hidden" />
          <p className="eyebrow mt-10 lg:mt-0">Lead dashboard</p>
          <h1 className="mt-2 font-heading text-[2.25rem] font-medium leading-tight tracking-[-0.01em]">{title}</h1>
          <p className="mt-2 text-black/60">{intro}</p>
          {children}
        </div>
      </div>
    </main>
  );
}
