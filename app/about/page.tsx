import AboutTeam from "@/components/about/AboutTeam";

export const metadata = { title: "About us | Robin" };

export default function AboutPage() {
  return (
    <main className="flex flex-1 flex-col bg-white">
      <AboutTeam standalone />
    </main>
  );
}
