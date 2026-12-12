import type { Metadata } from "next";
import { Suspense } from "react";
import EmployeeProofPortal from "@/components/verify/EmployeeProofPortal";
import { ScreenLoader } from "@/components/loaders";

export const metadata: Metadata = {
  title: "Prove from your service letter | Robin",
  description:
    "Answer a verifier's question about your service letter. Your file stays in your browser and only the answer is published, powered by Midnight zero-knowledge proofs.",
  robots: { index: false, follow: false },
};

// Employee page. Opened from the verifier's link (/prove/<id>).
// useParams() inside the portal reads the id, so the page stays dynamic and streams behind Suspense.
export default function ProvePage() {
  return (
    <Suspense fallback={<ScreenLoader variant="proof" fill label="Preparing your proof" />}>
      <EmployeeProofPortal />
    </Suspense>
  );
}
