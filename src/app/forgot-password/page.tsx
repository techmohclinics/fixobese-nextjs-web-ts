import type { Metadata } from "next";
import AuthCard from "@/components/auth/auth-card";
import ForgotPasswordForm from "@/components/auth/forgot-password-form";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ForgotPasswordPage() {
  const labels = await getUiLabels();
  return (
    <AuthCard
      subtitle={getUiLabelValue(labels, "AUTH_FORGOT_SUBTITLE")}
      titleKey="AUTH_FORGOT_TITLE"
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
}
