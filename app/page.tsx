import Hero from "@/components/home/hero/Hero";
import TrustHero from "@/components/home/trust/TrustHero";
import HowItWorks from "@/components/home/how-it-works/HowItWorks";
import HomeSections from "@/components/home/sections/HomeSections";

export default function HomePage() {
  return (
    <main className="flex flex-col bg-black">
      <Hero />
      <TrustHero />
      <HowItWorks />
      <HomeSections />
    </main>
  );
}
