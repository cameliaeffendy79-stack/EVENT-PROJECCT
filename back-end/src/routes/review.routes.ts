import { Router } from "express";
import { getLatestReviews, 
  getReviewsByEvent, 
  getMyReviews, 
  getOrganizerReviews,
  createReview, 
  updateReview,
  deleteReview } from "../controllers/review.controller";
import { authMiddleware, verifyRole } from "../middlewares/auth.middleware"; // Sesuaikan path-nya
import { Role } from "@prisma/client";

const router = Router();

router.get("/latest", getLatestReviews);



router.get("/event/:eventId", getReviewsByEvent);
router.post( "/", authMiddleware, verifyRole([Role.CUSTOMER]), createReview);
router.get("/me", authMiddleware, verifyRole([Role.CUSTOMER]), getMyReviews);
router.delete("/:id", authMiddleware, verifyRole([Role.CUSTOMER]), deleteReview);
router.put("/:id", authMiddleware, verifyRole([Role.CUSTOMER]), updateReview);
router.get("/organizer", authMiddleware, verifyRole([Role.ORGANIZER]), getOrganizerReviews);

export default router;