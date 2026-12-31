/**
 * The ERP renamed the Nutritionist service to Dietitian (decision 0137). Since step 2 (guide v7)
 * its answers say `dietitian` and the pair tile `endocrinologist_dietitian`; before it they said
 * `nutritionist` and `endocrinologist_nutritionist`. The portal works with the new keys everywhere
 * and still turns the old ones into them where an answer is read, so either ERP build works.
 */
export const serviceKey = <T extends string | null | undefined>(
  service: T,
): T | "dietitian" | "endocrinologist_dietitian" =>
  service === "nutritionist"
    ? "dietitian"
    : service === "endocrinologist_nutritionist"
      ? "endocrinologist_dietitian"
      : service;
