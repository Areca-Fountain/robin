import { ScreenLoader } from "@/components/loaders";

// Shown inside the dashboard shell while a dashboard page loads (the sidebar stays put).
export default function Loading() {
  return <ScreenLoader variant="page" fill label="Loading your page" />;
}
