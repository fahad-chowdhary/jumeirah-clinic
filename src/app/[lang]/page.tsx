import { Header } from "@/components/header/Header";
import { Appointment } from "@/components/sections/Appointment";
import { Footer } from "@/components/sections/Footer";
import { Hero } from "@/components/sections/Hero";
import { HowWeCare } from "@/components/sections/HowWeCare";
import { Insights } from "@/components/sections/Insights";
import { Services } from "@/components/sections/Services";
import { Specialists } from "@/components/sections/Specialists";
import { Welcome } from "@/components/sections/Welcome";

export default function Home() {
  return (
    <>
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero />
        <Welcome />
        <Services />
        <HowWeCare />
        <Specialists />
        <Insights />
        <Appointment />
      </main>
      <Footer />
    </>
  );
}
