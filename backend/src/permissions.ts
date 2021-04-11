import type { Role } from "./types/roles.js";

export const can = {
  employee: {
    create: ["ADMIN"] as const satisfies readonly Role[],
    readAny: ["ADMIN", "HR", "MANAGER"] as const satisfies readonly Role[],
    updateAny: ["ADMIN", "HR"] as const satisfies readonly Role[],
    delete: ["ADMIN"] as const satisfies readonly Role[],
  },
  leave: {
    approve: ["HR", "MANAGER"] as const satisfies readonly Role[],
    applySelf: ["ADMIN", "HR", "MANAGER", "EMPLOYEE"] as const satisfies readonly Role[],
  },
  payroll: {
    generate: ["ADMIN", "HR"] as const satisfies readonly Role[],
    readAny: ["ADMIN", "HR"] as const satisfies readonly Role[],
  },
  review: {
    conductTeam: ["MANAGER", "HR", "ADMIN"] as const satisfies readonly Role[],
    finalize: ["HR", "ADMIN"] as const satisfies readonly Role[],
  },
} as const;

export function roleIn(roles: readonly Role[], role: Role | undefined): boolean {
  return !!role && (roles as readonly string[]).includes(role);
}
