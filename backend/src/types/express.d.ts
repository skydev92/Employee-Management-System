import type { Role } from "./roles.js";

declare global {
  namespace Express {
    interface Request {
      user?: {
        sub: string;
        email: string;
        role: Role;
        employeeId?: string;
      };
    }
  }
}

export {};
