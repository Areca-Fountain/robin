import HeroNight from "@/components/home/hero/HeroNight";

/** Fixed night-sky backdrop shared by the verify pages (same sky as the home hero). */
export default function NightSky() {
  return (
    <div className="fixed inset-0 -z-10 bg-black" aria-hidden="true">
      <HeroNight />
    </div>
  );
}
