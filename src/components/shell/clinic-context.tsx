"use client";

import { createContext, useContext } from "react";
import { clinicFilter, type ContextClinic } from "@/lib/clinic-context";

type ClinicContextValue = {
  /** The clinic to send as `clinic`; `null` = all of the user's clinics (no filter). */
  clinicId: string | null;
  clinics: ContextClinic[];
  /** The account has no clinic at all: screens must not request clinic-scoped data. */
  noClinic: boolean;
};

export const ClinicContext = createContext<ClinicContextValue>({
  clinicId: null,
  clinics: [],
  noClinic: false,
});

export const makeClinicValue = (
  selection: string,
  clinics: ContextClinic[],
): ClinicContextValue => ({
  clinicId: clinicFilter(selection),
  clinics,
  noClinic: clinics.length === 0,
});

/** The Admin clinic context: pass `clinicId` as the `clinic` argument where an endpoint takes one. */
export const useClinicContext = () => useContext(ClinicContext);
