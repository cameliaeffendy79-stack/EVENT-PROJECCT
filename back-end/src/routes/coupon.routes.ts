import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { getMyCoupons } from "../controllers/coupon.controller";

const router = Router ();

router.get(
  "/my-coupons",
  authMiddleware,
  getMyCoupons
);

export default router;

