import type { Metadata } from "next";
import ResetPasswordScreen from "@/components/auth/reset-password-screen";

// Keep the reset link out of referrers and search results.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return <ResetPasswordScreen />;
}
