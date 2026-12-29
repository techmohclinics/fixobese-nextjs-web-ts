import Link from "@/components/ui/app-link";
import { getUiLabels } from "@/lib/services/ui-labels";
import { getUiLabelValue } from "@/lib/ui-label-messages";

export default async function NotFoundPage() {
  const labels = await getUiLabels();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="text-sm font-semibold tracking-widest text-primary">404</p>
      <h1 className="mt-3 text-3xl font-semibold">
        {getUiLabelValue(labels, "ERR_PAGE_NOT_FOUND_TITLE")}
      </h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        {getUiLabelValue(labels, "ERR_PAGE_NOT_FOUND_DESCRIPTION")}
      </p>
      <Link
        className="mt-6 rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground"
        href="/"
      >
        {getUiLabelValue(labels, "COMMON_HOME_ARIA")}
      </Link>
    </main>
  );
}
