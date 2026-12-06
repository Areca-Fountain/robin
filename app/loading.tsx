import { ScreenLoader } from "@/components/loaders";

// Shown by Next.js while any route segment without its own loading.tsx is streaming in.
export default function Loading() {
  return <ScreenLoader variant="page" fill messages={["Loading", "Fetching the page", "Nearly there"]} />;
}
