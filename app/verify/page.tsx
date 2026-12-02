import type { Metadata } from "next";
import VerifyPortal from "@/components/verify/VerifyPortal";

export const metadata: Metadata = {
  title: "Verify a service letter | Robin",
  description:
    "Upload a service letter PDF and check it against the record on the Cardano blockchain. The file stays on your device.",
};

export default function VerifyPage() {
  return <VerifyPortal />;
}
