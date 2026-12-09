import { http, HttpResponse, delay, type JsonBodyType } from "msw";

export const ERPNEXT_TEST_BASE_URL = "https://erpnext.fixobese.test";

export type ErpScenario =
  | "ok"
  | "400"
  | "401"
  | "403"
  | "404"
  | "409"
  | "423"
  | "429"
  | "500"
  | "503"
  | "timeout";

const STATUS: Record<Exclude<ErpScenario, "ok" | "timeout">, number> = {
  "400": 400,
  "401": 401,
  "403": 403,
  "404": 404,
  "409": 409,
  "423": 423,
  "429": 429,
  "500": 500,
  "503": 503,
};

/** Build a handler for one ERPNext method path, switchable by scenario. */
export function erpMethodHandler(
  method: string,
  scenario: ErpScenario = "ok",
  okBody: JsonBodyType = { message: {} },
) {
  return http.all(`${ERPNEXT_TEST_BASE_URL}/api/method/${method}`, async () => {
    if (scenario === "timeout") {
      await delay("infinite");
      return HttpResponse.json({});
    }
    if (scenario === "ok") return HttpResponse.json(okBody);
    return HttpResponse.json(
      { exc_type: `Scenario${scenario}`, message: `scenario ${scenario}` },
      { status: STATUS[scenario] },
    );
  });
}

export const handlers = [erpMethodHandler("fixobese.api.auth.sign_in")];
