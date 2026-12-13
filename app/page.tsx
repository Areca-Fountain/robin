import Hero from "@/components/home/hero/Hero";
import TrustHero from "@/components/home/trust/TrustHero";
import HowItWorks from "@/components/home/how-it-works/HowItWorks";
import Solutions from "@/components/home/solutions/Solutions";
import Platform from "@/components/home/platform/Platform";
import UniversityBanner from "@/components/home/university/UniversityBanner";
import AboutTeam from "@/components/about/AboutTeam";

export default function HomePage() {
  return (
    <main className="flex flex-col bg-black">
      <Hero />
      <TrustHero />
      <HowItWorks />
      <Solutions />
      <Platform />
      <UniversityBanner />
      <AboutTeam />
    </main>
  );
}
