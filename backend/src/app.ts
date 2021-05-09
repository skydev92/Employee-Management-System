import express from "express";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import { authRouter } from "./routes/auth.js";
import { employeesRouter } from "./routes/employees.js";
import { leavesRouter } from "./routes/leaves.js";
import { payrollRouter } from "./routes/payroll.js";
import { attendanceRouter } from "./routes/attendance.js";
import { onboardingRouter } from "./routes/onboarding.js";
import { reviewsRouter } from "./routes/reviews.js";
import { auditRouter } from "./routes/audit.js";

export function createApp(): express.Express {
  const app = express();
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(
    cors({
      origin: env.corsOrigin,
      credentials: true,
    }),
  );
  app.use(morgan(env.nodeEnv === "production" ? "combined" : "dev"));
  app.use(express.json());
  app.use(cookieParser());

  const authLimiter = rateLimit({ windowMs: 60_000, max: 40, standardHeaders: true });
  app.use("/api/auth/login", authLimiter);

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/api/auth", authRouter);
  app.use("/api/employees", employeesRouter);
  app.use("/api/leaves", leavesRouter);
  app.use("/api/payroll", payrollRouter);
  app.use("/api/attendance", attendanceRouter);
  app.use("/api/onboarding", onboardingRouter);
  app.use("/api/reviews", reviewsRouter);
  app.use("/api/audit", auditRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  return app;
}
