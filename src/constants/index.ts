export const SITE_CONFIG = {
  version: "0.1.0",
  nameLabel: "COMMON_APP_NAME",
  descriptionLabel: "COMMON_APP_DESCRIPTION",
} as const;

export const ROUTES = {
  home: "/",
  notFound: "/not-found",
  erpNextApi: "/api/erpnext",
} as const;

export const ERROR_CODES = {
  configuration: "CONFIGURATION_ERROR",
  erpNext: "ERPNEXT_ERROR",
  validation: "VALIDATION_ERROR",
  unknown: "UNKNOWN_ERROR",
} as const;

export const REVALIDATE_TAGS = {
  uiLabels: "ui-labels",
} as const;
