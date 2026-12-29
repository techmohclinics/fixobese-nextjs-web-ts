import { describe, expect, it } from "vitest";
import { UI_LABEL } from "@/constants/uiLabels";
import { adminEventText } from "@/lib/audit/admin-events";
import { createAudit } from "@/lib/audit/record";
import type { LabelTranslator } from "@/types";

describe("ADM-049 audit helper and activity words", () => {
  it("TC-ADM-049-06 passwords, OTPs, tokens and signed links in the details never reach the entry", async () => {
    const events: unknown[] = [];
    const audit = createAudit({ write: async (e) => void events.push(e) });
    await audit.record({
      actor: "u",
      role: "r",
      action: "x",
      recordType: "Patient",
      recordId: "FXO-1",
      outcome: "denied",
      meta: {
        password: "CANARY-PW",
        otp: "CANARY-OTP",
        access_token: "CANARY-TOKEN",
        refresh_token: "CANARY-REFRESH",
        url: "https://s3.test/x?X-Amz-Signature=CANARY-SIG",
        headers: { Authorization: "Bearer CANARY-AUTH" },
      },
    });
    const text = JSON.stringify(events);
    for (const c of [
      "CANARY-PW",
      "CANARY-OTP",
      "CANARY-TOKEN",
      "CANARY-REFRESH",
      "CANARY-AUTH",
    ])
      expect(text, c).not.toContain(c);
  });

  const t = ((key: string, values?: Record<string, string | number>) =>
    (UI_LABEL as Record<string, string>)[key].replace(/\{(\w+)\}/g, (_, k) =>
      String(values?.[k] ?? ""),
    )) as unknown as LabelTranslator;
  it("TC-ADM-049-05 each Admin event type has its words and an unknown type reads Updated the record", () => {
    expect(adminEventText({ type: "app_link_sent", patient: "Asha" }, t)).toBe(
      "Sent the app link to Asha by WhatsApp",
    );
    expect(
      adminEventText({ type: "patient_created", patient: "Asha" }, t),
    ).toBe("Added patient Asha");
    expect(
      adminEventText({ type: "assessment_sections", sections: "6, 7" }, t),
    ).toBe("Updated assessment sections: 6, 7");
    expect(adminEventText({ type: "profile_changed" }, t)).toBe(
      "Changed personal details",
    );
    expect(
      adminEventText(
        { type: "set_active", patient: "Asha", state: "inactive" },
        t,
      ),
    ).toBe("Marked Asha inactive");
    expect(adminEventText({ type: "something_new" }, t)).toBe(
      "Updated the record",
    );
  });
});
