import type { Metadata } from "next";
import BrandMark from "@/components/brand/brand-mark";
import SignInBanner from "@/components/auth/sign-in-banner";
import SignInForm from "@/components/auth/sign-in-form";
import { redirectIfSignedIn } from "@/lib/auth/guard";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";

export async function generateMetadata(): Promise<Metadata> {
  const labels = await getUiLabels();
  return {
    title: getUiLabelValue(labels, "META_LOGIN_TITLE"),
    description: getUiLabelValue(labels, "META_LOGIN_DESCRIPTION"),
  };
}

export const dynamic = "force-dynamic";

export default async function SignInPage() {
  await redirectIfSignedIn();
  const labels = await getUiLabels();

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-10 text-foreground">
      <section className="w-full max-w-md rounded-2xl border border-border bg-card p-7 shadow-sm sm:p-9">
        <BrandMark />
        <h1 className="mt-7 text-2xl font-semibold tracking-tight">
          {getUiLabelValue(labels, "AUTH_SIGN_IN_TITLE")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {getUiLabelValue(labels, "AUTH_SIGN_IN_SUBTITLE")}
        </p>
        <SignInBanner />
        <SignInForm />
      </section>
    </main>
  );
}
