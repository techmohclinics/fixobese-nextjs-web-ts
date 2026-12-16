import type { PlainUiLabelKey } from "@/types";

/**
 * The names that must read the same in the app and in every portal (ADM-027): section name,
 * domain name and tab name for the ERP's section numbers 1 to 7. Only label keys live here;
 * the wording is in the label catalogue. Section 7 shares the name of section 6.
 */
export type OasisNaming = {
  section: PlainUiLabelKey;
  domain: PlainUiLabelKey;
  tab: PlainUiLabelKey;
};

const NAMING: Record<number, OasisNaming> = {
  1: {
    section: "ADMIN_OASIS_S1_SECTION_NAME",
    domain: "ADMIN_OASIS_S1_DOMAIN_NAME",
    tab: "ADMIN_OASIS_S1_TAB",
  },
  2: {
    section: "ADMIN_OASIS_S2_SECTION_NAME",
    domain: "ADMIN_OASIS_S2_DOMAIN_NAME",
    tab: "ADMIN_OASIS_S2_TAB",
  },
  3: {
    section: "ADMIN_OASIS_S3_SECTION_NAME",
    domain: "ADMIN_OASIS_S3_DOMAIN_NAME",
    tab: "ADMIN_OASIS_S3_TAB",
  },
  4: {
    section: "ADMIN_OASIS_S4_SECTION_NAME",
    domain: "ADMIN_OASIS_S4_DOMAIN_NAME",
    tab: "ADMIN_OASIS_S4_TAB",
  },
  5: {
    section: "ADMIN_OASIS_S5_SECTION_NAME",
    domain: "ADMIN_OASIS_S5_DOMAIN_NAME",
    tab: "ADMIN_OASIS_S5_TAB",
  },
  6: {
    section: "ADMIN_OASIS_S6_SECTION_NAME",
    domain: "ADMIN_OASIS_S6_DOMAIN_NAME",
    tab: "ADMIN_OASIS_S6_TAB",
  },
  7: {
    section: "ADMIN_OASIS_S6_SECTION_NAME",
    domain: "ADMIN_OASIS_S7_DOMAIN_NAME",
    tab: "ADMIN_OASIS_S7_TAB",
  },
};

/** Keys for a section number from 1 to 7; any other number is a bug in the caller and throws. */
export function oasisNaming(section: number): OasisNaming {
  const found = Number.isInteger(section) ? NAMING[section] : undefined;
  if (!found) throw new RangeError(`Unknown OASIS section ${section}`);
  return found;
}
