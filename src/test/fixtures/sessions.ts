export type StaffRole = "dietitian" | "endocrinologist" | "personal_trainer";
export type SessionState = "active" | "deactivated" | "locked" | "wrong_role";

export interface StaffSessionFixture {
  userId: string;
  email: string;
  role: StaffRole;
  state: SessionState;
}

export function createSession(
  role: StaffRole,
  state: SessionState = "active",
): StaffSessionFixture {
  return {
    userId: `STAFF-${role}-1`,
    email: `${role}@fixobese.test`,
    role,
    state,
  };
}

export const sessions = {
  dietitian: createSession("dietitian"),
  endocrinologist: createSession("endocrinologist"),
  personalTrainer: createSession("personal_trainer"),
  deactivated: createSession("dietitian", "deactivated"),
  locked: createSession("endocrinologist", "locked"),
  wrongRole: createSession("personal_trainer", "wrong_role"),
} as const;
