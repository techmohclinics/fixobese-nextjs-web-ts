import RouteGate from "@/components/shell/route-gate";
import ReferralCardsScreen from "@/components/patient/referral-cards";

// Referrals (END-027): the ERP lists the patients this person reaches (`referral.create`).
export default function Page() {
  return (
    <RouteGate route="/referrals">
      <ReferralCardsScreen />
    </RouteGate>
  );
}
