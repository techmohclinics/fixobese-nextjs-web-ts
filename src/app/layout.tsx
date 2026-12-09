import type { Metadata } from "next";
import type { ReactNode } from "react";
import env from "@/env";
import Providers from "@/providers";
import { getUiLabels } from "@/lib/services/ui-labels";
import { PORTAL_ROLE_LABEL_KEY } from "@/lib/portal-role";
import { getUiLabelValue } from "@/lib/ui-label-messages";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const labels = await getUiLabels();
  return {
    metadataBase: new URL(env.NEXT_PUBLIC_APP_URL),
    title: {
      default: getUiLabelValue(labels, "META_LOGIN_TITLE"),
      template: `%s | ${labels.COMMON_APP_NAME.value}`,
    },
    description: getUiLabelValue(labels, "META_LOGIN_DESCRIPTION", {
      role: getUiLabelValue(
        labels,
        PORTAL_ROLE_LABEL_KEY[env.NEXT_PUBLIC_PORTAL_ROLE],
      ),
    }),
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
    <html lang="en">
      <body>
        <Providers
          portalRoleLabelKey={
            PORTAL_ROLE_LABEL_KEY[env.NEXT_PUBLIC_PORTAL_ROLE]
          }
          uiLabels={uiLabels}
        >
          {children}
        </Providers>
      </body>
    </html>
  );
}
