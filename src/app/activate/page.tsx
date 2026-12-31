import type { Metadata } from "next";
import ActivateScreen from "@/components/auth/activate-screen";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function ActivatePage() {
  return <ActivateScreen />;
}
