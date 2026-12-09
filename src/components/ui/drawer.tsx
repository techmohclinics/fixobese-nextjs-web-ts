"use client";

import Modal, { type ModalProps } from "@/components/ui/modal";

export type DrawerProps = Omit<ModalProps, "variant">;

/** Right-hand side panel (for example notifications). Same behaviour as `Dialog`. */
export default function Drawer(props: DrawerProps) {
  return <Modal {...props} variant="drawer" />;
}
