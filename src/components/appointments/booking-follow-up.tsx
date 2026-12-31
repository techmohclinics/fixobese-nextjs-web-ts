"use client";

import { useState, type ReactNode } from "react";
import AppointmentDetailsDialog from "@/components/appointments/appointment-details-dialog";
import MeetingLinkDialog from "@/components/appointments/meeting-link-dialog";

/**
 * What "View details" and "Add meeting link" on the booked screen (ADM-063) open, for every screen
 * that books: the details dialog of the new visit, or the meeting-link dialog. The parent renders
 * `node` outside the booking dialog, so these stay open after the booking dialog has closed.
 */
export function useBookingFollowUp({
  canBook,
  onChanged,
}: {
  canBook: boolean;
  onChanged?: () => void;
}): {
  viewDetails: (id: string) => void;
  addLink: (id: string) => void;
  node: ReactNode;
} {
  const [detailId, setDetailId] = useState<string | null>(null);
  const [linkId, setLinkId] = useState<string | null>(null);
  return {
    viewDetails: setDetailId,
    addLink: setLinkId,
    node: (
      <>
        <AppointmentDetailsDialog
          appointmentId={detailId}
          canBook={canBook}
          onChanged={onChanged}
          onClose={() => setDetailId(null)}
        />
        {linkId ? (
          <MeetingLinkDialog
            appointmentId={linkId}
            mode="save"
            onClose={() => setLinkId(null)}
            onDone={() => {
              setLinkId(null);
              onChanged?.();
            }}
            onRefused={() => onChanged?.()}
          />
        ) : null}
      </>
    ),
  };
}
