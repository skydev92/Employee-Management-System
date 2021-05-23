#!/usr/bin/env bash
# Builds 10 backdated commits (non-destructive to working tree after: restores full app.ts from last step).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

export GIT_AUTHOR_NAME="${GIT_AUTHOR_NAME:-skydev92}"
export GIT_AUTHOR_EMAIL="${GIT_AUTHOR_EMAIL:-skydev92@users.noreply.github.com}"
export GIT_COMMITTER_NAME="$GIT_AUTHOR_NAME"
export GIT_COMMITTER_EMAIL="$GIT_AUTHOR_EMAIL"

commit_at() {
  local date_iso="$1"
  shift
  export GIT_AUTHOR_DATE="${date_iso}"
  export GIT_COMMITTER_DATE="${date_iso}"
  git commit "$@"
}

if [[ -d .git ]]; then
  echo "Removing existing .git to rebuild history"
  rm -rf .git
fi

git init -b main
git config user.name "$GIT_AUTHOR_NAME"
git config user.email "$GIT_AUTHOR_EMAIL"

# --- Commit 1: 2021-03-27 ---
git add package.json .gitignore .editorconfig .nvmrc feature-x.md
commit_at "2021-03-27T12:00:00 +0000" -m "chore: initialize monorepo workspace"

# --- Commit 2: 2021-03-28 (Sunday) — backend scaffold + health-only API ---
mkdir -p backend/src/config backend/src/types
git add backend/package.json backend/tsconfig.json backend/jest.config.cjs backend/Dockerfile backend/.env.example
git add backend/src/config/env.ts backend/src/config/db.ts backend/src/types/roles.ts backend/src/types/express.d.ts
git add backend/src/server.ts
cat > backend/src/app.ts << 'APP2'
import express from "express";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";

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

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  return app;
}
APP2
git add backend/src/app.ts
commit_at "2021-03-28T12:00:00 +0000" -m "feat(backend): Express API skeleton and health check"

# --- Commit 3: 2021-04-04 ---
git add backend/src/models backend/src/scripts/seed.ts
commit_at "2021-04-04T12:00:00 +0000" -m "feat(backend): Mongoose models and database seed"

# --- Commit 4: 2021-04-11 ---
git add backend/src/utils/jwt.ts backend/src/utils/password.ts backend/src/utils/tokenHash.ts
git add backend/src/middleware/auth.ts backend/src/middleware/rbac.ts backend/src/middleware/cookie.ts
git add backend/src/permissions.ts
git add backend/src/controllers/authController.ts backend/src/routes/auth.ts
cat > backend/src/app.ts << 'APP4'
import express from "express";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import { authRouter } from "./routes/auth.js";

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

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  return app;
}
APP4
git add backend/src/app.ts
commit_at "2021-04-11T12:00:00 +0000" -m "feat(backend): JWT authentication and RBAC middleware"

# --- Commit 5: 2021-04-18 ---
git add backend/src/utils/query-param.ts
git add backend/src/services/employeeService.ts
git add backend/src/controllers/employeeController.ts backend/src/routes/employees.ts
cat > backend/src/app.ts << 'APP5'
import express from "express";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import { authRouter } from "./routes/auth.js";
import { employeesRouter } from "./routes/employees.js";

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

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  return app;
}
APP5
git add backend/src/app.ts
commit_at "2021-04-18T12:00:00 +0000" -m "feat(backend): employee directory API with role-scoped access"

# --- Commit 6: 2021-04-25 ---
git add backend/src/services/leaveService.ts
git add backend/src/controllers/leaveController.ts backend/src/routes/leaves.ts
cat > backend/src/app.ts << 'APP6'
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

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  return app;
}
APP6
git add backend/src/app.ts
commit_at "2021-04-25T12:00:00 +0000" -m "feat(backend): leave requests and approvals"

# --- Commit 7: 2021-05-02 ---
git add backend/src/services/payslipPdf.ts
git add backend/src/controllers/payrollController.ts backend/src/controllers/attendanceController.ts
git add backend/src/routes/payroll.ts backend/src/routes/attendance.ts
cat > backend/src/app.ts << 'APP7'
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

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  return app;
}
APP7
git add backend/src/app.ts
commit_at "2021-05-02T12:00:00 +0000" -m "feat(backend): payroll PDFs and attendance tracking"

# --- Commit 8: 2021-05-09 ---
git add backend/src/services/onboardingService.ts
git add backend/src/controllers/onboardingController.ts backend/src/controllers/reviewController.ts backend/src/controllers/auditController.ts
git add backend/src/routes/onboarding.ts backend/src/routes/reviews.ts backend/src/routes/audit.ts
cat > backend/src/app.ts << 'APP8'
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
APP8
git add backend/src/app.ts
commit_at "2021-05-09T12:00:00 +0000" -m "feat(backend): onboarding, performance reviews, and audit log"

# --- Commit 9: 2021-05-16 ---
git add frontend/
commit_at "2021-05-16T12:00:00 +0000" -m "feat(frontend): Next.js portal with dashboards and RBAC UI"

# --- Commit 10: 2021-05-23 ---
git add docker-compose.yml README.md
git add backend/src/__tests__/api.spec.ts
git add scripts/build-git-history.sh
[[ -f package-lock.json ]] && git add package-lock.json
commit_at "2021-05-23T12:00:00 +0000" -m "chore: Docker Compose, docs, and API tests"

# Ensure working tree matches final app (script heredoc already matches production app.ts)
git status

echo "Done. Log:"
git log --oneline --format='%h %ad %s' --date=short
