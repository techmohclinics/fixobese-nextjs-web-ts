/**
 * SHR-012 AC-6: a section call for a patient (records, medicines, comments...) that comes
 * back 404 may mean the user lost the patient (care team or clinic changed). The open
 * Patient Details page listens and re-checks the patient; a plain missing file or row
 * does not flip the page, only a refusal of the patient itself does.
 */
export const PATIENT_SECTION_REFUSED = "patient-section-refused";

const SECTION_PATH = /^\/api\/patients\/([^/?#]+)\/[^?#]+/;

export function reportSectionRefusal(path: string, status: number) {
  if (typeof window === "undefined" || status !== 404) return;
  const match = SECTION_PATH.exec(path);
  if (!match) return;
  window.dispatchEvent(
    new CustomEvent(PATIENT_SECTION_REFUSED, {
      detail: { patientId: decodeURIComponent(match[1]) },
    }),
  );
}
