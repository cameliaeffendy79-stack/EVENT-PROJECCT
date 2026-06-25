import { Router } from "express";
import { 
  createVoucherController, 
  getEventVouchersController,
  validateVoucherCodeController, 
  terminateVoucherController,
  getOrganizerVouchersController
} from "../controllers/voucher.controller";
import { verifyRole } from "../middlewares/auth.middleware";
import { Role } from "@prisma/client";

const router = Router();

// 1. Path Pembuatan Voucher oleh Organizer
router.post(
  "/events/:eventId/vouchers", 
  verifyRole([Role.ORGANIZER]), 
  createVoucherController
);

// 2. Path Mengambil Voucher Aktif untuk Customer (Tidak perlu login / Publik)
router.get(
  "/events/:eventId/vouchers",
  getEventVouchersController
);

// 3. Path Memberhentikan Voucher Secara Manual Sebelum Expired oleh Organizer
router.patch(
  "/vouchers/:voucherId/terminate",
  verifyRole([Role.ORGANIZER]),
  terminateVoucherController
);

// 4. validate voucher code
router.post(
  "/validate",
  verifyRole([Role.CUSTOMER]),
  validateVoucherCodeController
);


router.get(
  "/organizer/vouchers",
  verifyRole([Role.ORGANIZER]),
  getOrganizerVouchersController
);

export default router;