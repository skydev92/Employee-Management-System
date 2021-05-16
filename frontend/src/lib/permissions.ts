export const ROLES = ["ADMIN", "HR", "MANAGER", "EMPLOYEE"] as const;
export type Role = (typeof ROLES)[number];

export const can = {
  employee: { readAny: ["ADMIN", "HR", "MANAGER"] as const },
  leave: { approve: ["HR", "MANAGER"] as const },
  payroll: { generate: ["ADMIN", "HR"] as const, readAny: ["ADMIN", "HR"] as const },
  review: { finalize: ["HR", "ADMIN"] as const, conductTeam: ["MANAGER", "HR", "ADMIN"] as const },
} as const;

export function roleIn(roles: readonly Role[], role: Role | undefined) {
  return !!role && (roles as readonly string[]).includes(role);
}
