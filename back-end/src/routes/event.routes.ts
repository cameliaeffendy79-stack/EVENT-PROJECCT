import { Router } from "express";
import { validate } from "../middlewares/validate.middleware";
import { createEventSchema } from "../validations/event.schema";
import {
  getEvents, 
  getMyEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
} from "../controllers/event.controller";
import { authMiddleware, verifyRole } from "../middlewares/auth.middleware";
import { createVoucherController } from "../controllers/voucher.controller";
import { upload } from "../middlewares/upload.middleware"; // ← import dari config yang pakai memoryStorage
import { Role } from "@prisma/client";


const router = Router();



router.get("/my-events",authMiddleware, verifyRole([Role.ORGANIZER]), getMyEvents);

router.get("/", getEvents);
router.get("/:id", getEventById);


router.post("/", authMiddleware, upload.array("images", 3),validate(createEventSchema), createEvent);
router.post("/events/:eventId/vouchers", authMiddleware, createVoucherController);
router.put("/:id", authMiddleware, upload.array("images", 3), updateEvent);
router.patch("/:id", authMiddleware, upload.array("images", 3), updateEvent);
router.delete("/:id", authMiddleware, deleteEvent);

export default router;