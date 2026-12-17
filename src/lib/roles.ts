export const ROLES = ["free", "premium", "lux", "admin"] as const;
export type Role = (typeof ROLES)[number];
