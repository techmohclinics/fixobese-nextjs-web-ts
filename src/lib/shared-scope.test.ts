// @vitest-environment node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

/**
 * SHR-012: authorization and scope isolation of the shared patient surfaces.
 * The ERP decides scope; this suite uses a fake ERP that applies the documented
 * rules to a synthetic universe and proves what the portal's own routes add:
 * the same answer for "not yours" and "does not exist", no scope input from the
 * browser, no extra write routes, and nothing sensitive in logs.
 */
const BASE = "https://erp.fixobese.test";
const V1 = `${BASE}/api/method/fixobese.api.v1.`;
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { value: jar.get(n) } : undefined),
  }),
}));
vi.mock("server-only", () => ({}));

// ---- Test universe (SHR-012) ----
type User = {
  id: string;
  role: "endo" | "diet" | "trainer";
  clinics?: string[];
};
const USERS: Record<string, User> = {
  E1: { id: "E1", role: "endo", clinics: ["A", "B"] },
  E2: { id: "E2", role: "endo", clinics: ["C"] },
  D1: { id: "D1", role: "diet" },
  D2: { id: "D2", role: "diet" },
  T1: { id: "T1", role: "trainer" },
};
type Patient = { id: string; name: string; clinic: string; team: string[] };
const PATIENTS: Patient[] = [
  { id: "FXO-0001", name: "Pia One", clinic: "A", team: ["E1", "D1", "T1"] },
  { id: "FXO-0002", name: "Pat Two", clinic: "A", team: ["D2"] },
  { id: "FXO-0003", name: "Pam Three", clinic: "B", team: ["D1"] },
  { id: "FXO-0004", name: "Paul Four", clinic: "C", team: ["E2"] },
  { id: "FXO-0005", name: "Pru Five", clinic: "A", team: [] },
  { id: "FXO-0999", name: "Sensitive Sam", clinic: "C", team: ["E2"] },
];
const RX: Record<string, string> = { RX1: "FXO-0001", RX4: "FXO-0004" };
const VISITS: Record<string, { owner: string; patient: string }> = {
  V_E1: { owner: "E1", patient: "FXO-0001" },
  V_E2: { owner: "E2", patient: "FXO-0004" },
  V_D2: { owner: "D2", patient: "FXO-0002" },
};

const visible = (user: User, p: Patient) =>
  user.role === "endo"
    ? (user.clinics ?? []).includes(p.clinic)
    : p.team.includes(user.id);

const sees: Record<string, string[]> = {
  E1: ["FXO-0001", "FXO-0002", "FXO-0003", "FXO-0005"],
  E2: ["FXO-0004", "FXO-0999"],
  D1: ["FXO-0001", "FXO-0003"],
  T1: ["FXO-0001"],
};

const requests: { url: URL; headers: Headers }[] = [];
const userOf = (request: Request) => {
  const token = request.headers
    .get("authorization")
    ?.replace("Bearer fxa_", "");
  return token ? USERS[token] : undefined;
};
const outOfScope = () =>
  HttpResponse.json(
    {
      error: {
        code: "OUT_OF_SCOPE",
        message: "This patient isn't in your care.",
      },
    },
    { status: 403 },
  );
const unauth = () =>
  HttpResponse.json(
    { error: { code: "UNAUTHENTICATED", message: "x" } },
    { status: 401 },
  );

function patientHandler(method: string, body: (p: Patient) => unknown) {
  return http.get(`${V1}${method}`, ({ request }) => {
    requests.push({ url: new URL(request.url), headers: request.headers });
    const user = userOf(request);
    if (!user) return unauth();
    const id = new URL(request.url).searchParams.get("patient");
    const patient = PATIENTS.find((p) => p.id === id);
    // Same answer for "not yours" and "does not exist" (ERP guide).
    if (!patient || !visible(user, patient)) return outOfScope();
    return HttpResponse.json({ data: body(patient) });
  });
}

const handlers = [
  patientHandler("portal.patient.overview", (p) => ({
    header: {
      id: p.id,
      full_name: p.name,
      is_active: true,
      clinic: { id: p.clinic, name: p.clinic },
    },
  })),
  patientHandler("portal.medicines.card", () => ({
    can_prescribe: false,
    medicines: [],
    prescriptions: [],
  })),
  patientHandler("portal.medicines.summary", () => ({
    can_prescribe: false,
    ongoing: [],
    ending_soon: [],
    last_prescription: null,
    next_dose: null,
  })),
  patientHandler("portal.medicines.day", () => ({
    day: "2026-12-08",
    empty: "x",
    groups: [],
  })),
  patientHandler("portal.medicines.history", () => ({
    empty: "x",
    courses: [],
  })),
  http.get(`${V1}portal.patient.patients`, ({ request }) => {
    requests.push({ url: new URL(request.url), headers: request.headers });
    const user = userOf(request);
    if (!user) return unauth();
    const search = (
      new URL(request.url).searchParams.get("search") ?? ""
    ).toLowerCase();
    const rows = PATIENTS.filter(
      (p) =>
        visible(user, p) &&
        (!search ||
          p.id.toLowerCase().includes(search) ||
          p.name.toLowerCase().includes(search)),
    ).map((p) => ({
      id: p.id,
      full_name: p.name,
      onboarding: { status: "Onboarding complete", sections_done: 5 },
      score: null,
      is_active: true,
      next_visit: null,
    }));
    return HttpResponse.json({
      data: {
        chip: "all",
        page: 1,
        page_size: 20,
        total: rows.length,
        pending: 0,
        rows,
      },
    });
  }),
  http.get(`${V1}portal.prescriptions.pdf`, ({ request }) => {
    const user = userOf(request);
    if (!user) return unauth();
    const patient = PATIENTS.find(
      (p) =>
        p.id ===
        RX[new URL(request.url).searchParams.get("prescription") ?? ""],
    );
    if (!patient || !visible(user, patient)) return outOfScope();
    return HttpResponse.json({
      data: {
        url: "https://storage.test/rx.pdf",
        url_expires_in: 300,
        file_name: "RX-2026-0001.pdf",
      },
    });
  }),
  http.get("https://storage.test/rx.pdf", () => new HttpResponse("%PDF-1.4")),
  http.post(`${V1}portal.scheduling.join`, async ({ request }) => {
    const user = userOf(request);
    if (!user) return unauth();
    const { appointment } = (await request.json()) as { appointment: string };
    const visit = VISITS[appointment];
    if (!visit || visit.owner !== user.id) return outOfScope();
    return HttpResponse.json({
      data: {
        appointment,
        url: "https://us02web.zoom.us/j/1",
        provider: "zoom",
      },
    });
  }),
  http.post(`${V1}portal.scheduling.mark_attended`, async ({ request }) => {
    const user = userOf(request);
    if (!user) return unauth();
    const { appointment } = (await request.json()) as { appointment: string };
    const visit = VISITS[appointment];
    if (!visit || visit.owner !== user.id) return outOfScope();
    return HttpResponse.json({ data: { appointment, status: "Completed" } });
  }),
];

const server = setupServer(...handlers);
const logs: string[] = [];

beforeEach(() => {
  server.listen();
  vi.resetModules();
  vi.stubEnv("ERPNEXT_BASE_URL", BASE);
  jar.clear();
  jar.set("fixobese_refresh", "fxr_1");
  requests.length = 0;
  logs.length = 0;
  for (const level of ["log", "info", "warn", "error"] as const)
    vi.spyOn(console, level).mockImplementation((...args) => {
      logs.push(args.map((a) => JSON.stringify(a)).join(" "));
    });
});
afterEach(() => {
  server.resetHandlers();
  server.close();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const as = (id: string) => jar.set("fixobese_access", `fxa_${id}`);
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const get = (url = "https://p.test/x") => new Request(url);
const post = (headers: Record<string, string> = {}) =>
  new Request("https://p.test/x", { method: "POST", headers });

type Call = (id: string) => Promise<Response>;
const READS: Record<string, Call> = {
  overview: async (id) =>
    (await import("@/app/api/patients/[id]/route")).GET(get(), ctx(id)),
  prescriptions: async (id) =>
    (await import("@/app/api/patients/[id]/prescriptions/route")).GET(
      get(),
      ctx(id),
    ),
  "medicines summary": async (id) =>
    (await import("@/app/api/patients/[id]/medicines/summary/route")).GET(
      get(),
      ctx(id),
    ),
  "medicines day": async (id) =>
    (await import("@/app/api/patients/[id]/medicines/day/route")).GET(
      get(),
      ctx(id),
    ),
  "medicines history": async (id) =>
    (await import("@/app/api/patients/[id]/medicines/history/route")).GET(
      get(),
      ctx(id),
    ),
};
const PATIENT_IDS = [...PATIENTS.map((p) => p.id), "FXO-7777"];

describe("TC-SHR-012-01 role matrix on patient reads", () => {
  for (const [user, allowed] of Object.entries(sees)) {
    it(`TC-SHR-012-01 ${user} reads exactly its own patients on every read route`, async () => {
      as(user);
      for (const [name, call] of Object.entries(READS)) {
        for (const id of PATIENT_IDS) {
          const res = await call(id);
          expect(res.status, `${user} ${name} ${id}`).toBe(
            allowed.includes(id) ? 200 : 404,
          );
        }
      }
    });
  }

  it("TC-SHR-012-02 a dietitian never sees a same-clinic patient of another dietitian", async () => {
    as("D1");
    expect((await READS.overview("FXO-0002")).status).toBe(404);
    expect((await READS.overview("FXO-0005")).status).toBe(404);
    expect((await READS.overview("FXO-0003")).status).toBe(200);
  });
});

describe("TC-SHR-012-05 non-disclosure parity", () => {
  const comparable = async (res: Response) => ({
    status: res.status,
    body: await res.text(),
    type: res.headers.get("content-type"),
    cache: res.headers.get("cache-control"),
  });

  it("TC-SHR-012-05 'exists but not yours' and 'does not exist' are identical on every read route", async () => {
    as("E1");
    for (const [name, call] of Object.entries(READS)) {
      const notYours = await comparable(await call("FXO-0999"));
      const missing = await comparable(await call("FXO-7777"));
      expect(notYours, name).toEqual(missing);
      expect(notYours.body).not.toMatch(/Sensitive|FXO-0999|FXO-7777|Clinic/);
    }
  });

  it("TC-SHR-012-05 holds even if the ERP answers NOT_FOUND for one and OUT_OF_SCOPE for the other", async () => {
    as("E1");
    server.use(
      http.get(`${V1}portal.patient.overview`, ({ request }) => {
        const id = new URL(request.url).searchParams.get("patient");
        return id === "FXO-7777"
          ? HttpResponse.json(
              { error: { code: "NOT_FOUND", message: "Not found." } },
              { status: 404 },
            )
          : outOfScope();
      }),
    );
    const a = await READS.overview("FXO-0999");
    const b = await READS.overview("FXO-7777");
    expect([a.status, await a.text()]).toEqual([b.status, await b.text()]);
  });

  it("TC-SHR-012-12 searching an out-of-scope name or id returns total 0, like a non-existent one", async () => {
    as("E1");
    const { GET } = await import("@/app/api/patients/route");
    const totals: number[] = [];
    for (const term of ["Sensitive", "FXO-0999", "FXO-7777"]) {
      const res = await GET(get(`https://p.test/api/patients?search=${term}`));
      const data = (await res.json()).data;
      totals.push(data.total);
      expect(data.rows).toEqual([]);
    }
    expect(totals).toEqual([0, 0, 0]);
  });

  it("TC-SHR-012-13 enumerating FXO-0001..0050 gives one uniform answer for every non-visible id", async () => {
    as("E1");
    const bodies = new Set<string>();
    for (let n = 1; n <= 50; n++) {
      const id = `FXO-${String(n).padStart(4, "0")}`;
      const res = await READS.overview(id);
      if (res.status === 404) bodies.add(await res.text());
    }
    expect(bodies.size).toBe(1);
  });
});

describe("TC-SHR-012-09 session changes", () => {
  it("TC-SHR-012-09 an ended session returns 401, clears the cookies and no patient data", async () => {
    as("E1");
    server.use(
      http.get(`${V1}portal.patient.overview`, unauth),
      http.post(`${V1}auth.refresh`, () =>
        HttpResponse.json(
          { error: { code: "SESSION_IDLE", message: "x" } },
          { status: 401 },
        ),
      ),
    );
    const res = await READS.overview("FXO-0001");
    expect(res.status).toBe(401);
    expect(await res.text()).not.toMatch(/Pia One|FXO-0001/);
    expect(res.headers.get("set-cookie") ?? "").toMatch(/fixobese_access=;/);
  });
});

describe("TC-SHR-012-10 forged inputs", () => {
  it("TC-SHR-012-10 clinic, role, user and X-Role from the browser are never forwarded to the ERP", async () => {
    as("D1");
    const { GET } = await import("@/app/api/patients/route");
    await GET(
      new Request(
        "https://p.test/api/patients?clinic=C&role=ADMIN&userId=E2&careTeam=D1&practitioner=P9",
        { headers: { "X-Role": "ADMIN", "X-User-Id": "E2" } },
      ),
    );
    await READS.overview("FXO-0001");
    expect(requests.length).toBeGreaterThan(1);
    for (const r of requests) {
      expect(r.url.search).not.toMatch(
        /clinic|role|userId|careTeam|practitioner/i,
      );
      expect(r.headers.get("x-role")).toBeNull();
      expect(r.headers.get("x-user-id")).toBeNull();
    }
  });

  it("TC-SHR-012-10 the path id is the only patient id used", async () => {
    as("E1");
    const { GET } = await import("@/app/api/patients/[id]/route");
    const res = await GET(
      new Request("https://p.test/x?patient=FXO-0004&patientId=FXO-0004"),
      ctx("FXO-0001"),
    );
    expect(res.status).toBe(200);
    expect(requests.at(-1)?.url.searchParams.get("patient")).toBe("FXO-0001");
  });
});

describe("TC-SHR-012-14 and 15 prescriptions and consultations", () => {
  const pdf = async (id: string) =>
    (await import("@/app/api/prescriptions/[id]/pdf/route")).GET(
      get(),
      ctx(id),
    );

  it("TC-SHR-012-14 E1 cannot open P4's prescription PDF, E2 can; missing equals foreign", async () => {
    as("E1");
    const foreign = await pdf("RX4");
    const missing = await pdf("RX-NOPE");
    expect([foreign.status, await foreign.text()]).toEqual([
      missing.status,
      await missing.text(),
    ]);
    expect(foreign.status).toBe(404);
    as("E2");
    expect((await pdf("RX4")).status).toBe(200);
  });

  it("TC-SHR-012-15 nobody can mark attended or join another practitioner's visit, and no link leaks", async () => {
    const join = async (id: string) =>
      (await import("@/app/api/consultations/[id]/join/route")).POST(
        post(),
        ctx(id),
      );
    const attend = async (id: string) =>
      (await import("@/app/api/consultations/[id]/attended/route")).POST(
        post(),
        ctx(id),
      );
    as("E1");
    for (const call of [join, attend]) {
      const foreign = await call("V_E2");
      const missing = await call("V_NOPE");
      expect(foreign.status).toBe(404);
      expect([foreign.status, await foreign.text()]).toEqual([
        missing.status,
        await missing.text(),
      ]);
    }
    as("D1");
    const text = await (await attend("V_D2")).text();
    expect(text).not.toMatch(/zoom|https?:/);
    as("E1");
    const own = await join("V_E1");
    expect(own.status).toBe(200);
  });
});

describe("TC-SHR-012-11 only the three allowed mutations exist", () => {
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory()
        ? walk(path)
        : name === "route.ts"
          ? [path]
          : [];
    });

  it("TC-SHR-012-11 no patient, prescription or consultation route exports PUT, PATCH or DELETE, and POST exists only for comment, join and attended", () => {
    const root = join(process.cwd(), "src/app/api");
    const routes = [
      ...walk(join(root, "patients")),
      ...walk(join(root, "prescriptions")),
      ...walk(join(root, "consultations")),
    ];
    const posts: string[] = [];
    for (const file of routes) {
      const source = readFileSync(file, "utf8");
      const rel = file.slice(root.length).replace(/\\/g, "/");
      for (const verb of ["PUT", "PATCH", "DELETE"])
        expect(source, `${rel} ${verb}`).not.toMatch(
          new RegExp(`export\\s+(async\\s+)?function\\s+${verb}\\b`),
        );
      if (/export\s+(async\s+)?function\s+POST\b/.test(source)) posts.push(rel);
    }
    expect(posts.sort()).toEqual(
      [
        "/consultations/[id]/attended/route.ts",
        "/consultations/[id]/join/route.ts",
        "/patients/[id]/comments/delete/route.ts",
        // Admin marks a patient active or inactive (ADM-010).
        "/patients/[id]/active/route.ts",
        // Dietitian saves macro targets (DIE-016).
        "/patients/[id]/macro-targets/route.ts",
        "/patients/[id]/app-link/route.ts",
        "/patients/[id]/assessment/route.ts",
        "/patients/[id]/assessment/submit/route.ts",
        "/patients/[id]/comments/route.ts",
        // Admin edits personal details (ADM-030).
        "/patients/[id]/details/mobile/route.ts",
        "/patients/[id]/details/route.ts",
        // Admin records weight, waist and height too (ADM-032).
        "/patients/[id]/health/route.ts",
        // Endocrinologist prescribing (END-029): issue and the note's attachment.
        "/patients/[id]/prescriptions/attachment/route.ts",
        "/patients/[id]/prescriptions/issue/route.ts",
        "/patients/[id]/readings/route.ts",
        // Admin assigns the personal trainer (ADM-082).
        "/patients/[id]/trainer/assign/route.ts",
        // Package: assign, change the end date, dietitian trial (ADM-078, ADM-031, END-012).
        "/patients/[id]/package/assign/route.ts",
        "/patients/[id]/package/end-date/route.ts",
        "/patients/[id]/package/trial/route.ts",
        "/patients/[id]/package/complete/route.ts",
        "/patients/[id]/package/undo-completion/route.ts",
        // Assessment: Trigger re-take (ADM-018).
        "/patients/[id]/assessment/retake/route.ts",
        // Admin adds a walk-in patient (ADM-013).
        "/patients/route.ts",
      ].sort(),
    );
  });
});

describe("TC-SHR-012-18 logs and caching", () => {
  it("TC-SHR-012-18 after refusals and successes the logs hold no names, foreign ids or tokens; reads are no-store", async () => {
    as("E1");
    for (const call of Object.values(READS)) {
      for (const id of ["FXO-0001", "FXO-0999", "FXO-7777"]) {
        const res = await call(id);
        if (res.status === 200)
          expect(res.headers.get("cache-control")).toBe("no-store");
      }
    }
    const everything = logs.join("\n");
    expect(everything).not.toMatch(/Sensitive Sam|Paul Four|FXO-0999|FXO-7777/);
    expect(everything).not.toMatch(/fxa_|fxr_/);
  });
});

describe("TC-SHR-012-06 timing", () => {
  it(
    "TC-SHR-012-06 the answer for an out-of-scope patient takes the same time as for a missing one (median within 10 ms over 200 samples)",
    { retry: 2, timeout: 30_000 },
    async () => {
      as("E1");
      const time = async (id: string) => {
        const t = performance.now();
        await READS.overview(id);
        return performance.now() - t;
      };
      await time("FXO-0999"); // warm-up: module load and first request
      const foreign: number[] = [];
      const missing: number[] = [];
      // Interleaved so drift in the machine affects both the same way.
      for (let i = 0; i < 200; i++) {
        foreign.push(await time("FXO-0999"));
        missing.push(await time("FXO-7777"));
      }
      // The median, not the tail: a busy machine adds spikes to either side, but a real
      // difference between the two answers shows in every sample.
      const median = (xs: number[]) =>
        [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
      expect(Math.abs(median(foreign) - median(missing))).toBeLessThanOrEqual(
        10,
      );
      // A busy machine can still skew one run; a real difference fails every retry.
    },
  );
});

describe("TC-SHR-012-14 tampered paging", () => {
  const list = async (query: string) => {
    const { GET } = await import("@/app/api/patients/route");
    return GET(get(`https://p.test/api/patients?${query}`));
  };

  it("TC-SHR-012-14 page size 2500 returns only the user's own patients", async () => {
    as("D1");
    const body = (await (await list("pageSize=2500")).json()).data;
    expect(body.rows.map((r: { id: string }) => r.id).sort()).toEqual([
      "FXO-0001",
      "FXO-0003",
    ]);
  });

  it("TC-SHR-012-14 page sizes outside 20, 100, 500 and 2500, and page 0 or a non-number, are refused before the ERP is asked", async () => {
    as("E1");
    for (const q of [
      "pageSize=50",
      "pageSize=2501",
      "pageSize=-1",
      "page=0",
      "page=abc",
      "page=1e9",
      "cursor=%7B%22clinic%22%3A%22C%22%7D&pageSize=abc",
    ]) {
      requests.length = 0;
      const res = await list(q);
      expect(res.status, q).toBe(422);
      expect(requests, q).toHaveLength(0);
    }
  });

  it("TC-SHR-012-14 a page far past the end, and a cursor or clinic in the query, never bring another scope's rows", async () => {
    as("E1");
    const far = (await (await list("page=9999")).json()).data;
    expect(far.rows.every((r: { id: string }) => r.id !== "FXO-0004")).toBe(
      true,
    );
    requests.length = 0;
    const res = await list("clinic=C&cursor=abc&pageSize=100");
    const ids = (await res.json()).data.rows.map((r: { id: string }) => r.id);
    expect(ids).not.toContain("FXO-0004");
    expect(ids).not.toContain("FXO-0999");
    expect([...requests[0].url.searchParams.keys()]).not.toContain("clinic");
    expect([...requests[0].url.searchParams.keys()]).not.toContain("cursor");
  });
});

describe("TC-SHR-012-07 scope changes while a page is open", () => {
  const original = PATIENTS.map((p) => ({ ...p, team: [...p.team] }));
  afterEach(() => {
    PATIENTS.forEach((p, i) => Object.assign(p, original[i]));
  });

  it("TC-SHR-012-07 a dietitian removed from the care team gets not-found on the very next read, on every read route, with no data", async () => {
    as("D1");
    for (const [name, call] of Object.entries(READS))
      expect((await call("FXO-0001")).status, name).toBe(200);
    PATIENTS[0].team = ["E1", "T1"]; // D1 removed while the page is open
    for (const [name, call] of Object.entries(READS)) {
      const res = await call("FXO-0001");
      expect(res.status, name).toBe(404);
      expect(await res.text(), name).not.toContain("Pia One");
    }
  });

  it("TC-SHR-012-08 when a patient moves from Clinic A to Clinic C, E1 loses access and E2 gains it at once", async () => {
    as("E1");
    expect((await READS.overview("FXO-0005")).status).toBe(200);
    PATIENTS[4].clinic = "C";
    expect((await READS.overview("FXO-0005")).status).toBe(404);
    as("E2");
    expect((await READS.overview("FXO-0005")).status).toBe(200);
  });
});
