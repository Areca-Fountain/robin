import { ScreenLoader } from "@/components/loaders";

export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-12">
      <ScreenLoader variant="chain" fill messages={["Opening the verifier", "Connecting to Cardano"]} />
    </main>
  );
}
