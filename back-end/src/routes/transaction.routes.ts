import { Router } from "express";

import {
  createTransaction,
  getMyTransactions,
  getOrganizerTransactions,
  getTransactionDetail,
  acceptTransaction,
  rejectTransaction,
  cancelTransaction,
  uploadPaymentProof,
} from "../controllers/transaction.controller";

import { authMiddleware } from "../middlewares/auth.middleware";

import { upload } from "../middlewares/upload.middleware";

const router = Router();

// ✅ CREATE — customer buat booking
router.post(
  "/",
  authMiddleware,
  createTransaction
);

// ✅ GET MY TRANSACTIONS — customer lihat transaksinya sendiri
router.get(
  "/my-transactions",
  authMiddleware,
  getMyTransactions
);

// ✅ GET ORGANIZER TRANSACTIONS — organizer lihat semua transaksi eventnya
router.get(
  "/organizer",
  authMiddleware,
  getOrganizerTransactions
);

// ✅ GET DETAIL — customer atau organizer lihat detail satu transaksi
router.get(
  "/:id",
  authMiddleware,
  getTransactionDetail
);

// ✅ UPLOAD PAYMENT PROOF — customer upload bukti bayar
// WAITING_FOR_PAYMENT → WAITING_FOR_ADMIN_CONFIRMATION
router.patch(
  "/:id/payment-proof",
  authMiddleware,
  upload.single("payment_proof"),
  uploadPaymentProof
);

// ✅ ACCEPT — organizer konfirmasi pembayaran
// WAITING_FOR_ADMIN_CONFIRMATION → DONE
router.patch(
  "/:id/accept",
  authMiddleware,
  acceptTransaction
);

// ✅ REJECT — organizer tolak pembayaran
// WAITING_FOR_ADMIN_CONFIRMATION → REJECTED
router.patch(
  "/:id/reject",
  authMiddleware,
  rejectTransaction
);

// ✅ CANCEL — customer batalkan transaksi sebelum bayar
// WAITING_FOR_PAYMENT → CANCELED
router.patch(
  "/:id/cancel",
  authMiddleware,
  cancelTransaction
);

export default router;