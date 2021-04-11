import type { Request, Response } from "express";
import { z } from "zod";
import { User } from "../models/User.js";
import { Employee } from "../models/Employee.js";
import { signAccess, signRefresh, verifyRefresh } from "../utils/jwt.js";
import { hashRefreshToken, safeCompareTokenHash } from "../utils/tokenHash.js";
import { clearRefreshCookie, setRefreshCookie } from "../middleware/cookie.js";
import type { Role } from "../types/roles.js";

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["ADMIN", "HR", "MANAGER", "EMPLOYEE"]),
  employeeId: z.string(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function toUserDto(user: InstanceType<typeof User>, employeeId: string) {
  return {
    id: String(user._id),
    email: user.email,
    role: user.role as Role,
    employeeId,
  };
}

export async function register(req: Request, res: Response): Promise<void> {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { email, password, role, employeeId } = parsed.data;
  const emp = await Employee.findById(employeeId);
  if (!emp) {
    res.status(400).json({ error: "Employee not found" });
    return;
  }
  const exists = await User.findOne({ email });
  if (exists) {
    res.status(409).json({ error: "Email already registered" });
    return;
  }
  const user = await User.create({
    email,
    passwordHash: password,
    role,
    employeeId,
  });
  res.status(201).json({ user: toUserDto(user, employeeId) });
}

export async function login(req: Request, res: Response): Promise<void> {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid credentials" });
    return;
  }
  const { email, password } = parsed.data;
  const user = await User.findOne({ email });
  if (!user) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const ok = await user.comparePassword(password);
  if (!ok) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const employeeId = String(user.employeeId);
  const accessToken = signAccess({
    sub: String(user._id),
    email: user.email,
    role: user.role as Role,
    employeeId,
  });
  const refresh = signRefresh(String(user._id));
  user.refreshTokenHash = hashRefreshToken(refresh);
  await user.save();
  setRefreshCookie(res, refresh);
  res.json({
    accessToken,
    user: toUserDto(user, employeeId),
  });
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const token = req.cookies?.refresh as string | undefined;
  if (!token) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  let sub: string;
  try {
    sub = verifyRefresh(token).sub;
  } catch {
    clearRefreshCookie(res);
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const user = await User.findById(sub);
  if (!user?.refreshTokenHash) {
    clearRefreshCookie(res);
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const valid = safeCompareTokenHash(token, user.refreshTokenHash);
  if (!valid) {
    clearRefreshCookie(res);
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const employeeId = String(user.employeeId);
  const accessToken = signAccess({
    sub: String(user._id),
    email: user.email,
    role: user.role as Role,
    employeeId,
  });
  const nextRefresh = signRefresh(String(user._id));
  user.refreshTokenHash = hashRefreshToken(nextRefresh);
  await user.save();
  setRefreshCookie(res, nextRefresh);
  res.json({ accessToken });
}

export async function logout(req: Request, res: Response): Promise<void> {
  const token = req.cookies?.refresh as string | undefined;
  if (token) {
    try {
      const { sub } = verifyRefresh(token);
      await User.findByIdAndUpdate(sub, { $set: { refreshTokenHash: null } });
    } catch {
      /* ignore */
    }
  }
  clearRefreshCookie(res);
  res.status(204).send();
}

export async function me(req: Request, res: Response): Promise<void> {
  const u = req.user!;
  const user = await User.findById(u.sub).lean();
  if (!user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  res.json({
    user: {
      id: String(user._id),
      email: user.email,
      role: user.role,
      employeeId: String(user.employeeId),
    },
  });
}
