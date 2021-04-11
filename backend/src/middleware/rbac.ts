import type { NextFunction, Request, Response } from "express";
import type { Role } from "../types/roles.js";

export function requireRole(...allowed: Role[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const role = req.user?.role;
    if (!role || !allowed.includes(role)) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    next();
  };
}

/** Allow if requester is the given employee id, or has one of the roles */
export function requireSelfOrRole(
  getTargetEmployeeId: (req: Request) => string | undefined,
  ...allowed: Role[]
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const role = req.user?.role;
    const selfId = req.user?.employeeId;
    const target = getTargetEmployeeId(req);
    if (role && allowed.includes(role)) {
      next();
      return;
    }
    if (selfId && target && selfId === target) {
      next();
      return;
    }
    res.status(403).json({ error: "Forbidden" });
  };
}
