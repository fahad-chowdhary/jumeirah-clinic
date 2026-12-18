import { Reveal } from "@/components/ui/Reveal";
import { getT } from "@/i18n/server";
import { AppointmentForm } from "./appointment/AppointmentForm";
import { ImagePanel } from "./appointment/ImagePanel";

export async function Appointment() {
  const { t } = await getT();
  return (
    <section id="appointment" aria-labelledby="appointment-title" className="pb-16 sm:pb-20 lg:pb-[134px]">
      <div className="container-x">
        <Reveal
          y={40}
          className="relative overflow-hidden rounded-[20px] bg-[linear-gradient(318deg,var(--color-blue)_38%,var(--color-sand)_110%)] px-3 pb-3 pt-9 sm:px-8 sm:pb-8 sm:pt-12 lg:px-[52px] lg:pb-[54px] lg:pt-[57px]"
        >
          <div className="grid gap-8 lg:grid-cols-[minmax(0,638fr)_minmax(0,405fr)] lg:justify-between lg:gap-[71px]">
            <div>
              <h2 id="appointment-title" className="on-dark px-3 font-heading text-[2.125rem] font-medium leading-[0.98] text-white sm:px-0 lg:text-[3.125rem]">
                {t.appointment.titleLine1} <br className="hidden sm:block" />
                {t.appointment.titleLine2}
              </h2>
              <div className="mt-8 rounded-[20px] bg-white px-5 py-7 sm:px-[30px] sm:py-[38px] lg:mt-[35px]">
                <AppointmentForm />
              </div>
            </div>
            <div className="hidden lg:block">
              <ImagePanel />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
