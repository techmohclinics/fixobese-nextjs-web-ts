import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AuthCard from "@/components/auth/auth-card";
import VerifyForm from "@/components/auth/verify-form";
import { COOKIE } from "@/lib/auth/session-cookies";
import { parseMask } from "@/lib/auth/otp";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";

export const metadata: Metadata = { robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function VerifyPage() {
  const jar = await cookies();
  // No challenge (never signed in, expired or already used): back to sign-in.
  if (!jar.get(COOKIE.challenge)?.value) redirect("/");
  const { mask, resendIn } = parseMask(jar.get(COOKIE.challengeMask)?.value);
  const labels = await getUiLabels();
  const subtitle = getUiLabelValue(labels, "AUTH_VERIFY_SUBTITLE", {
    maskedNumber: mask,
  });
  return (
    <AuthCard subtitle={subtitle} titleKey="AUTH_VERIFY_TITLE">
      <VerifyForm resendIn={resendIn} />
    </AuthCard>
  );
}
