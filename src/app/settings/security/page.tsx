import type { Metadata } from "next";
import TwoStepSettings from "@/components/settings/two-step-settings";
import { requireAnySession } from "@/lib/auth/guard";

export const metadata: Metadata = { robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function SecurityPage() {
  const { me } = await requireAnySession("/settings/security");
  return <TwoStepSettings initialOn={me.staff?.two_step === true} />;
}
