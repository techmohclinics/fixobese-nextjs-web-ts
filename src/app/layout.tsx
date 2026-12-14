import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Figtree, Geist } from "next/font/google";
import env from "@/env";
import Providers from "@/providers";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";
import "./globals.css";

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
  display: "swap",
});

// Headings use Geist (Figma H1 to H6); body text stays Figtree.
const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const labels = await getUiLabels();
  return {
    metadataBase: new URL(env.NEXT_PUBLIC_APP_URL),
    title: {
      default: getUiLabelValue(labels, "META_LOGIN_TITLE"),
      template: `%s | ${labels.COMMON_APP_NAME.value}`,
    },
    description: getUiLabelValue(labels, "META_LOGIN_DESCRIPTION"),
    applicationName: labels.COMMON_APP_NAME.value,
  };
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const uiLabels = await getUiLabels();

  return (
    <html className={`${figtree.variable} ${geist.variable}`} lang="en">
      <body>
        <Providers uiLabels={uiLabels}>{children}</Providers>
      </body>
    </html>
  );
}
