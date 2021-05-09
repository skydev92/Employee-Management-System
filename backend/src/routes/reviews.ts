import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  createCycle,
  finalizeReview,
  listCycles,
  myReview,
  submitManager,
  submitSelf,
  teamReviews,
} from "../controllers/reviewController.js";

const r = Router();
r.use(requireAuth);
r.get("/cycles", listCycles);
r.post("/cycles", createCycle);
r.get("/me", myReview);
r.post("/me/submit-self", submitSelf);
r.get("/team", teamReviews);
r.post("/:id/submit-manager", submitManager);
r.post("/:id/finalize", finalizeReview);

export const reviewsRouter = r;
