import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  assignEmployee,
  completeOnboarding,
  completeTask,
  listTemplates,
  myTasks,
  onboardingOverview,
  skipTask,
  upsertTemplate,
} from "../controllers/onboardingController.js";

const r = Router();
r.use(requireAuth);
r.get("/templates", listTemplates);
r.post("/templates", upsertTemplate);
r.get("/me", myTasks);
r.post("/tasks/:id/complete", completeTask);
r.post("/tasks/:id/skip", skipTask);
r.post("/assign/:employeeId", assignEmployee);
r.get("/overview", onboardingOverview);
r.post("/complete/:employeeId", completeOnboarding);

export const onboardingRouter = r;
