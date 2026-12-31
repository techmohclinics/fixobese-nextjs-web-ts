import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
const ERP_TIMEOUT_MS = 2000;

async function erpReachable() {
  const base = process.env.ERPNEXT_BASE_URL;
  if (!base) return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ERP_TIMEOUT_MS);
  try {
    const res = await fetch(new URL("/api/method/ping", base), {
      signal: controller.signal,
      cache: "no-store",
    });
    return res.status < 500;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function labelsReadable() {
  try {
    JSON.parse(
      await readFile(
        join(process.cwd(), "public", "ui-labels-en.json"),
        "utf8",
      ),
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * GET /api/health (HRD-006): component statuses only. No host name, version, secret or error text.
 * 503 when the ERP does not answer within 2 seconds; the sign-in page does not depend on this call.
 */
export async function GET() {
  const [erp, labels] = await Promise.all([erpReachable(), labelsReadable()]);
  const ok = erp && labels;
  return NextResponse.json(
    {
      status: ok ? "ok" : "degraded",
      components: {
        app: "up",
        labels: labels ? "up" : "down",
        erp: erp ? "up" : "down",
      },
    },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
