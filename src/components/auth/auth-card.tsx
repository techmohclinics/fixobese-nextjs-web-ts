"use client";

import type { ReactNode } from "react";
import BrandMark from "@/components/brand/brand-mark";
import useUiLabels from "@/hooks/use-ui-label";
import type { PlainUiLabelKey } from "@/types";

/** Shared frame for the staff auth screens. */
export default function AuthCard({
  titleKey,
  subtitle,
  children,
}: {
  titleKey: PlainUiLabelKey;
  subtitle?: string;
  children?: ReactNode;
}) {
  const { getUiLabel } = useUiLabels();
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-10 text-foreground">
      <section className="w-full max-w-md rounded-2xl border border-border bg-card p-7 shadow-sm sm:p-9">
        <BrandMark />
        <h1 className="mt-7 text-2xl font-semibold tracking-tight">
          {getUiLabel(titleKey)}
        </h1>
        {subtitle ? (
          <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
        ) : null}
        {children}
      </section>
    </main>
  );
}
