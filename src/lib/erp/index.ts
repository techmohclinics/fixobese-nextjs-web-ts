import "server-only";

import env from "@/env";
import { createV1Client } from "@/lib/erp/v1-client";

/** Portal API client bound to `ERPNEXT_BASE_URL` (the same host as the service-token client). */
const client = createV1Client(env.ERPNEXT_BASE_URL);
export const erpV1 = client;
