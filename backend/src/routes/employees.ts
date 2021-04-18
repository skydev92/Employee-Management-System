import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  createEmployee,
  deleteEmployee,
  getEmployee,
  listEmployees,
  updateEmployee,
} from "../controllers/employeeController.js";

const r = Router();
r.use(requireAuth);
r.get("/", listEmployees);
r.get("/:id", getEmployee);
r.post("/", createEmployee);
r.patch("/:id", updateEmployee);
r.delete("/:id", deleteEmployee);

export const employeesRouter = r;
