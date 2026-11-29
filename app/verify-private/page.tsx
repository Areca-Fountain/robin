import type { Metadata } from "next";
import PrivateVerifyPortal from "@/components/verify/PrivateVerifyPortal";

export const metadata: Metadata = {
  title: "Private verification | Robin",
  description:
    "Ask an employee to prove one fact about their service letter. You see only the answer, powered by Midnight zero-knowledge proofs.",
};

export default function PrivateVerifyPage() {
  return <PrivateVerifyPortal />;
}
