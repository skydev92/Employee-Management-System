import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { downloadPayslip, myPayslips, runPayroll } from "../controllers/payrollController.js";

const r = Router();
r.use(requireAuth);
r.post("/run", runPayroll);
r.get("/me", myPayslips);
r.get("/slips/:id/pdf", downloadPayslip);

export const payrollRouter = r;
