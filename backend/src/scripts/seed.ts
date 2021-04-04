import mongoose from "mongoose";
import { config } from "dotenv";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { Employee } from "../models/Employee.js";
import { User } from "../models/User.js";
import { LeaveBalance } from "../models/LeaveBalance.js";
import { OnboardingTemplate } from "../models/OnboardingTemplate.js";
import { SalaryStructure } from "../models/SalaryStructure.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: join(__dirname, "../../.env") });

const MONGO = process.env.MONGO_URI ?? "mongodb://127.0.0.1:27017/ems";
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? "admin@example.com";
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "Admin123!";

async function ensureLeaveBalance(employeeId: mongoose.Types.ObjectId): Promise<void> {
  const year = new Date().getFullYear();
  await LeaveBalance.findOneAndUpdate(
    { employeeId, year },
    { $setOnInsert: { employeeId, year, balances: { CL: 12, SL: 6, PL: 15 } } },
    { upsert: true },
  );
}

async function main(): Promise<void> {
  await mongoose.connect(MONGO);
  console.log("Seeding…");

  let tmpl = await OnboardingTemplate.findOne({ name: "Default" });
  if (!tmpl) {
    tmpl = await OnboardingTemplate.create({
      name: "Default",
      tasks: [
        {
          title: "Sign offer letter",
          description: "Upload signed PDF",
          dueDays: 3,
          assigneeRole: "EMPLOYEE",
        },
        {
          title: "IT equipment",
          description: "Collect laptop",
          dueDays: 5,
          assigneeRole: "HR",
        },
        {
          title: "Benefits enrollment",
          description: "Complete forms",
          dueDays: 10,
          assigneeRole: "EMPLOYEE",
        },
      ],
    });
    console.log("Created default onboarding template");
  }

  let manager = await Employee.findOne({ employeeCode: "EMP-MGR-001" });
  if (!manager) {
    manager = await Employee.create({
      employeeCode: "EMP-MGR-001",
      firstName: "Sam",
      lastName: "Manager",
      designation: "Engineering Manager",
      department: "Engineering",
      dateOfJoining: new Date("2020-01-15"),
      status: "active",
    });
    if (!(await User.findOne({ email: "manager@example.com" }))) {
      await User.create({
        email: "manager@example.com",
        passwordHash: "Manager123!",
        role: "MANAGER",
        employeeId: manager._id,
      });
    }
    await ensureLeaveBalance(manager._id);
    console.log("Created manager");
  }

  let hr = await Employee.findOne({ employeeCode: "EMP-HR-001" });
  if (!hr) {
    hr = await Employee.create({
      employeeCode: "EMP-HR-001",
      firstName: "Riley",
      lastName: "HR",
      designation: "HR Partner",
      department: "People",
      dateOfJoining: new Date("2019-06-01"),
      status: "active",
    });
    if (!(await User.findOne({ email: "hr@example.com" }))) {
      await User.create({
        email: "hr@example.com",
        passwordHash: "Hr123456!",
        role: "HR",
        employeeId: hr._id,
      });
    }
    await ensureLeaveBalance(hr._id);
    console.log("Created HR");
  }

  let ic = await Employee.findOne({ employeeCode: "EMP-001" });
  if (!ic && manager) {
    ic = await Employee.create({
      employeeCode: "EMP-001",
      firstName: "Alex",
      lastName: "Employee",
      designation: "Software Engineer",
      department: "Engineering",
      managerId: manager._id,
      dateOfJoining: new Date("2023-03-01"),
      status: "active",
    });
    if (!(await User.findOne({ email: "employee@example.com" }))) {
      await User.create({
        email: "employee@example.com",
        passwordHash: "Employee123!",
        role: "EMPLOYEE",
        employeeId: ic._id,
      });
    }
    await ensureLeaveBalance(ic._id);
    await SalaryStructure.findOneAndUpdate(
      { employeeId: ic._id },
      {
        $setOnInsert: {
          employeeId: ic._id,
          effectiveFrom: new Date("2023-03-01"),
          basic: 80000,
          hra: 32000,
          allowances: [{ name: "Bonus", amount: 5000 }],
          deductions: [{ name: "Tax", amount: 15000 }],
        },
      },
      { upsert: true },
    );
    console.log("Created IC");
  }

  let adminEmp = await Employee.findOne({ employeeCode: "EMP-ADM-001" });
  if (!adminEmp) {
    adminEmp = await Employee.create({
      employeeCode: "EMP-ADM-001",
      firstName: "Avery",
      lastName: "Admin",
      designation: "System Admin",
      department: "IT",
      dateOfJoining: new Date("2018-01-01"),
      status: "active",
    });
    if (!(await User.findOne({ email: ADMIN_EMAIL }))) {
      await User.create({
        email: ADMIN_EMAIL,
        passwordHash: ADMIN_PASSWORD,
        role: "ADMIN",
        employeeId: adminEmp._id,
      });
    }
    await ensureLeaveBalance(adminEmp._id);
    console.log("Created admin");
  }

  console.log("Seed complete.");
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
