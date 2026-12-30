/**
 * The ERP renamed the Nutritionist service to Dietitian (decision 0137, step 1): requests say
 * `dietitian`, but answers still carry the old key `nutritionist` until its step 2. The portal
 * works with `dietitian` everywhere and turns the old key into it where an answer is read, so
 * step 2 changes nothing here. The pair `endocrinologist_nutritionist` keeps its name until the
 * ERP announces its new one.
 */
export const serviceKey = <T extends string | null | undefined>(
  service: T,
): T | "dietitian" => (service === "nutritionist" ? "dietitian" : service);
