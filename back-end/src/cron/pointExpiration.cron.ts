import cron from "node-cron";
import prisma from "../prisma/client";
import { TransactionStatus } from "@prisma/client";
import { rollbackTransaction } from "../controllers/transaction.controller";

//////////////////////////////////////////////////
// ✅ CRON JOB: AUTO-EXPIRE, AUTO-CANCEL, & POINTS EXPIRATION
//
// Tiga skenario yang ditangani:
//
// 1. EXPIRE — WAITING_FOR_PAYMENT + expired_at sudah lewat
//    → Status: EXPIRED + Rollback penuh
//
// 2. CANCEL — WAITING_FOR_ADMIN_CONFIRMATION + expired_at sudah lewat
//    → Status: CANCELED + Rollback penuh
//
// 3. POINTS EXPIRATION (Edge Case Requirement)
//    Mengecek poin referral yang masa berlakunya sudah lewat 3 bulan,
//    menghanguskannya, dan mengoreksi `points_balance` user secara aman.
//////////////////////////////////////////////////

export const startTransactionCronJob = (): void => {
  // ✅ Jalankan setiap 5 menit
  cron.schedule("*/5 * * * *", async () => {
    console.log(`[CRON] Running transaction & points cleanup at ${new Date().toISOString()}`);

    const now = new Date();

    try {
      ///////////////////////////////////////////////
      // SCENARIO 1: EXPIRE
      // WAITING_FOR_PAYMENT yang melewati expired_at
      ///////////////////////////////////////////////
      const expiredTransactions = await prisma.transactions.findMany({
        where: {
          status:     TransactionStatus.WAITING_FOR_PAYMENT,
          expired_at: { lt: now },
        },
        include: { transaction_items: true },
      });

      for (const trx of expiredTransactions) {
        try {
          await rollbackTransaction(trx);

          await prisma.transactions.update({
            where: { id: trx.id },
            data:  { status: TransactionStatus.EXPIRED },
          });

          console.log(`[CRON] Transaction #${trx.id} → EXPIRED`);
        } catch (err) {
          console.error(`[CRON] Failed to expire transaction #${trx.id}:`, err);
        }
      }

      ///////////////////////////////////////////////
      // SCENARIO 2: CANCEL
      // WAITING_FOR_ADMIN_CONFIRMATION yang melewati expired_at
      ///////////////////////////////////////////////
      const pendingConfirmationTransactions = await prisma.transactions.findMany({
        where: {
          status:     TransactionStatus.WAITING_FOR_ADMIN_CONFIRMATION,
          expired_at: { lt: now },
        },
        include: { transaction_items: true },
      });

      for (const trx of pendingConfirmationTransactions) {
        try {
          await rollbackTransaction(trx);

          await prisma.transactions.update({
            where: { id: trx.id },
            data:  { status: TransactionStatus.CANCELED },
          });

          console.log(`[CRON] Transaction #${trx.id} → CANCELED (organizer timeout)`);
        } catch (err) {
          console.error(`[CRON] Failed to cancel transaction #${trx.id}:`, err);
        }
      }

      ///////////////////////////////////////////////
      // 🔥 SCENARIO 3: POINTS EXPIRATION (New Implementation)
      // Mencari poin yang kadaluarsa (lt: now) dan belum hangus/terpakai (is_used: false)
      ///////////////////////////////////////////////
      const expiredPoints = await prisma.points.findMany({
        where: {
          expired_at: { lt: now },
          is_used: false,
        },
      });

      let pointCleanupCount = 0;

      for (const point of expiredPoints) {
        // Lewati jika record point tidak terhubung dengan user_id
        if (!point.user_id) continue;

        try {
          // Gunakan transaksi ACID agar pengurangan balance dan update status point berjalan seirama
          await prisma.$transaction(async (tx) => {
            const user = await tx.users.findUnique({
              where: { id: point.user_id! },
            });

            if (user) {
              // Hitung saldo baru dengan memastikan nilai balance tidak pernah minus (< 0)
              const newBalance = Math.max(0, (user.points_balance || 0) - (point.amount || 0));

              await tx.users.update({
                where: { id: user.id },
                data: { points_balance: newBalance },
              });
            }

            // Tandai baris poin ini agar statusnya berubah menjadi true (sudah diproses/hangus)
            await tx.points.update({
              where: { id: point.id },
              data: { is_used: true },
            });
          });

          pointCleanupCount++;
        } catch (err) {
          console.error(`[CRON] Failed to invalidate expired point ID #${point.id} for User #${point.user_id}:`, err);
        }
      }

      // Ringkasan Log Aktivitas Cron
      const totalProcessed = expiredTransactions.length + pendingConfirmationTransactions.length + pointCleanupCount;

      if (totalProcessed > 0) {
        console.log(
          `[CRON] Cleanup Done — Expired Trx: ${expiredTransactions.length}, Canceled Trx: ${pendingConfirmationTransactions.length}, Expired Points Revoked: ${pointCleanupCount}`
        );
      }
    } catch (err) {
      console.error("[CRON] Cleanup Hub execution failed:", err);
    }
  });

  console.log("[CRON] Transaction & Points cleanup job registered (every 5 minutes)");
};