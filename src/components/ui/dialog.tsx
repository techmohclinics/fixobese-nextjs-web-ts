"use client";

import Modal, { type ModalProps } from "@/components/ui/modal";

export type DialogProps = Omit<ModalProps, "variant">;

/** Centred modal dialog. Props are documented on `ModalProps`. */
export default function Dialog(props: DialogProps) {
  return <Modal {...props} variant="dialog" />;
}
