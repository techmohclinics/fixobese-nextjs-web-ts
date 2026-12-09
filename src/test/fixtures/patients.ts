export interface SyntheticPatient {
  id: string;
  name: string;
  email: string;
  phone: string;
  careTeam: {
    dietitianId: string;
    endocrinologistId: string;
    trainerId: string | null;
  };
  clinicId: string;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic synthetic patients. All data is obviously fake. */
export function generatePatients(count: number, seed = 1): SyntheticPatient[] {
  const rand = mulberry32(seed);
  const pick = (n: number) => Math.floor(rand() * n) + 1;
  return Array.from({ length: count }, (_, index) => {
    const n = index + 1;
    const code = String(n).padStart(4, "0");
    return {
      id: `FXO-${code}`,
      name: `Test Patient ${code}`,
      email: `patient${code}@fixobese.test`,
      phone: `+91 90000 00${String(n % 1000).padStart(3, "0")}`,
      careTeam: {
        dietitianId: `STAFF-DIE-${pick(3)}`,
        endocrinologistId: `STAFF-END-${pick(3)}`,
        trainerId: rand() < 0.7 ? `STAFF-TRN-${pick(3)}` : null,
      },
      clinicId: `CLINIC-${pick(2)}`,
    };
  });
}
