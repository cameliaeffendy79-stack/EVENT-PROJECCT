import { Request, Response } from "express";
import prisma from "../prisma/client";
import { TransactionStatus, Role } from "@prisma/client";
import { uploadToCloudinary } from "../services/upload.service";
import { sanitizeNumber } from "../helpers/sanitize";

//////////////////////////////////////////////////
// ✅ CREATE TRANSACTION
// Supports: points, coupon, voucher discounts
//////////////////////////////////////////////////
export const createTransaction = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = (req as any).user;

    if (!user || user.role !== Role.CUSTOMER) {
      res.status(403).json({ message: "Only customer can book event" });
      return;
    }

    const eventId     = sanitizeNumber(req.body.event_id);
    const ticketId    = sanitizeNumber(req.body.ticket_id);
    const quantity    = sanitizeNumber(req.body.quantity);
    const couponId    = sanitizeNumber(req.body.coupon_id);
    const voucherId   = sanitizeNumber(req.body.voucher_id);
    const pointsToUse = sanitizeNumber(req.body.points_used) ?? 0;

    if (!eventId || !ticketId) {
      res.status(400).json({ message: "Invalid event or ticket id" });
      return;
    }

    if (!quantity || quantity < 1) {
      res.status(400).json({ message: "Quantity must be at least 1" });
      return;
    }

    // ✅ SATU BLOK TRANSAKSI (Semua logika masuk ke sini agar aman & atomik)
    const transaction = await prisma.$transaction(async (tx) => {
      
      // 1. Validasi Event
      const event = await tx.events.findUnique({ where: { id: eventId } });
      if (!event) throw new Error("Event not found");
      if (event.organizer_id === user.id) throw new Error("Organizer cannot buy own event");

      // 2. Validasi & Lock Ticket (Pessimistic Locking)
      const ticket = await tx.tickets.findUnique({ where: { id: ticketId } });
      if (!ticket) throw new Error("Ticket not found");
      if (ticket.event_id !== eventId) throw new Error("Ticket does not belong to this event");
      
      const available = (ticket.quota || 0) - (ticket.sold || 0);
      if (available < quantity) throw new Error("Not enough ticket quota");

      const originalPrice = (ticket.price || 0) * quantity;
      let totalDiscount = 0;
      let validatedCouponId = null;

      // 3. Validasi Kupon
      if (couponId) {
        const coupon = await tx.coupons.findUnique({ where: { id: couponId } });
        if (!coupon || coupon.user_id !== user.id || coupon.is_used || (coupon.expired_at && coupon.expired_at < new Date())) {
          throw new Error("Invalid or expired coupon");
        }
        totalDiscount += Math.min(coupon.discount_amount || 0, originalPrice);
        validatedCouponId = couponId;
      }

      // 4. Validasi Voucher
      let validatedVoucherId = null;
      if (voucherId) {
        const voucher = await tx.vouchers.findUnique({ where: { id: voucherId } });
        if (!voucher || voucher.event_id !== eventId || (voucher.used_count || 0) >= (voucher.quota || 0)) {
          throw new Error("Invalid or exhausted voucher");
        }
        const priceAfterCoupon = originalPrice - totalDiscount;
        totalDiscount += Math.min(voucher.discount_amount || 0, priceAfterCoupon);
        validatedVoucherId = voucherId;
      }

      // 5. Validasi Poin
      let validatedPointsUsed = 0;
      if (pointsToUse > 0) {
        const dbUser = await tx.users.findUnique({ where: { id: user.id }, select: { points_balance: true } });
        const balance = dbUser?.points_balance ?? 0;
        if (pointsToUse > balance) throw new Error("Insufficient points balance");
        
        const priceAfterDiscounts = originalPrice - totalDiscount;
        validatedPointsUsed = Math.min(pointsToUse, priceAfterDiscounts);
        totalDiscount += validatedPointsUsed;
      }

      const finalPrice = Math.max(0, originalPrice - totalDiscount);

      // 6. Create Transaction
      const created = await tx.transactions.create({
        data: {
          user_id: user.id,
          event_id: eventId,
          status: TransactionStatus.WAITING_FOR_PAYMENT,
          total_price: originalPrice,
          original_price: originalPrice,
          discount_amount: totalDiscount,
          final_price: finalPrice,
          points_used: validatedPointsUsed,
          coupon_id: validatedCouponId,
          voucher_id: validatedVoucherId,
          expired_at: new Date(Date.now() + 2 * 60 * 60 * 1000),
          transaction_items: {
            create: { ticket_id: ticketId, quantity, price: ticket.price || 0, subtotal: originalPrice },
          },
        },
        include: { events: true, transaction_items: true, coupons: true, vouchers: true },
      });

      // 7. Update data lainnya
      await tx.tickets.update({ where: { id: ticketId }, data: { sold: { increment: quantity } } });
      if (validatedCouponId) await tx.coupons.update({ where: { id: validatedCouponId }, data: { is_used: true } });
      if (validatedPointsUsed > 0) await tx.users.update({ where: { id: user.id }, data: { points_balance: { decrement: validatedPointsUsed } } });

      return created;
    });

    res.status(201).json({
      message: "Booking created successfully",
      data: {
        ...transaction,
        price_breakdown: {
          original_price: `IDR ${transaction.original_price?.toLocaleString("id-ID")}`,
          discount_amount: `IDR ${transaction.discount_amount?.toLocaleString("id-ID")}`,
          points_used: `IDR ${transaction.points_used?.toLocaleString("id-ID")}`,
          final_price: `IDR ${transaction.final_price?.toLocaleString("id-ID")}`,
        },
      },
    });
  } catch (error: any) {
    res.status(400).json({ message: error.message || "Error creating transaction" });
  }
};

//////////////////////////////////////////////////
// ✅ GET MY TRANSACTIONS (CUSTOMER)
//////////////////////////////////////////////////
export const getMyTransactions = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = (req as any).user;

    const transactions = await prisma.transactions.findMany({
      where: { user_id: user.id },
      include: {
        events: true,
        coupons: true,
        vouchers: true,
        transaction_items: {
          include: { tickets: true },
        },
      },
      orderBy: { created_at: "desc" },
    });

    res.status(200).json({ data: transactions });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

//////////////////////////////////////////////////
// ✅ GET ORGANIZER TRANSACTIONS
//////////////////////////////////////////////////
export const getOrganizerTransactions = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = (req as any).user;

    if (!user || user.role !== Role.ORGANIZER) {
      res.status(403).json({ message: "Only organizer can access" });
      return;
    }

    const transactions = await prisma.transactions.findMany({
      where: {
        events: { organizer_id: user.id },
      },
      include: {
        users: {
          select: { id: true, name: true, email: true },
        },
        events:   true,
        coupons:  true,
        vouchers: true,
        transaction_items: {
          include: { tickets: true },
        },
      },
      orderBy: { created_at: "desc" },
    });

    res.status(200).json({ data: transactions });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

//////////////////////////////////////////////////
// ✅ GET TRANSACTION DETAIL
//////////////////////////////////////////////////
export const getTransactionDetail = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = sanitizeNumber(req.params.id);

    if (!id) {
      res.status(400).json({ message: "Invalid transaction id" });
      return;
    }

    const user = (req as any).user;

    const transaction = await prisma.transactions.findUnique({
      where: { id },
      include: {
        users: {
          select: { id: true, name: true, email: true },
        },
        events: true,
        transaction_items: {
          include: { tickets: true },
        },
        coupons:  true,
        vouchers: true,
      },
    });

    if (!transaction) {
      res.status(404).json({ message: "Transaction not found" });
      return;
    }

    if (user.role === Role.CUSTOMER && transaction.user_id !== user.id) {
      res.status(403).json({ message: "Forbidden" });
      return;
    }

    if (user.role === Role.ORGANIZER) {
      const event = await prisma.events.findUnique({
        where:  { id: transaction.event_id || 0 },
        select: { organizer_id: true },
      });
      if (!event || event.organizer_id !== user.id) {
        res.status(403).json({ message: "Forbidden" });
        return;
      }
    }

    res.status(200).json({ data: transaction });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ message: "Failed to get transaction" });
  }
};

//////////////////////////////////////////////////
// ✅ UPLOAD PAYMENT PROOF (CUSTOMER)
// WAITING_FOR_PAYMENT → WAITING_FOR_ADMIN_CONFIRMATION
//////////////////////////////////////////////////
export const uploadPaymentProof = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = sanitizeNumber(req.params.id);

    if (!id) {
      res.status(400).json({ message: "Invalid transaction id" });
      return;
    }

    const user        = (req as any).user;
    const transaction = await prisma.transactions.findUnique({ where: { id } });

    if (!transaction) {
      res.status(404).json({ message: "Transaction not found" });
      return;
    }
    if (transaction.user_id !== user.id) {
      res.status(403).json({ message: "Forbidden" });
      return;
    }
    if (transaction.expired_at && transaction.expired_at < new Date()) {
      res.status(400).json({ message: "Transaction has expired" });
      return;
    }
    if (transaction.status !== TransactionStatus.WAITING_FOR_PAYMENT) {
      res.status(400).json({
        message: "Payment proof can only be uploaded for pending transactions",
      });
      return;
    }
    if (transaction.payment_proof) {
      res.status(400).json({ message: "Payment proof already uploaded" });
      return;
    }
    if (!(req as any).file) {
      res.status(400).json({ message: "Payment proof is required" });
      return;
    }

    const imageUrl = await uploadToCloudinary((req as any).file, "payment-proofs");

    const updated = await prisma.transactions.update({
      where: { id },
      data: {
        payment_proof: imageUrl,
        status:        TransactionStatus.WAITING_FOR_ADMIN_CONFIRMATION,
        // 3 days for organizer to confirm
        expired_at: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      },
    });

    res.status(200).json({ message: "Payment proof uploaded", data: updated });
  } catch (error: any) {
    res.status(500).json({
      message: error.message || "Error uploading payment proof",
    });
  }
};

//////////////////////////////////////////////////
// ✅ ACCEPT TRANSACTION (ORGANIZER)
// WAITING_FOR_ADMIN_CONFIRMATION → DONE
//////////////////////////////////////////////////
export const acceptTransaction = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = sanitizeNumber(req.params.id);
    if (!id) {
      res.status(400).json({ message: "Invalid transaction id" });
      return;
    }

    const user = (req as any).user;
    if (!user || user.role !== Role.ORGANIZER) {
      res.status(403).json({ message: "Only organizer can accept" });
      return;
    }

    const transaction = await prisma.transactions.findUnique({
      where:   { id },
      include: { events: true },
    });

    if (!transaction) {
      res.status(404).json({ message: "Transaction not found" });
      return;
    }
    if (transaction.events?.organizer_id !== user.id) {
      res.status(403).json({ message: "Forbidden" });
      return;
    }
    if (transaction.status !== TransactionStatus.WAITING_FOR_ADMIN_CONFIRMATION) {
      res.status(400).json({
        message: "Only transactions waiting for confirmation can be accepted",
      });
      return;
    }

    const updated = await prisma.$transaction(
  async (tx) => {

    if (transaction.voucher_id) {
      await tx.vouchers.update({
        where: {
          id: transaction.voucher_id,
        },
        data: {
          used_count: {
            increment: 1,
          },
        },
      });
    }

    return await tx.transactions.update({
      where: { id },
      data: {
        status: TransactionStatus.DONE,
      },
    });
  }
);

    res.status(200).json({ message: "Transaction accepted", data: updated });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

//////////////////////////////////////////////////
// ✅ REJECT TRANSACTION (ORGANIZER)
// WAITING_FOR_ADMIN_CONFIRMATION → REJECTED
//////////////////////////////////////////////////
export const rejectTransaction = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = sanitizeNumber(req.params.id);
    if (!id) {
      res.status(400).json({ message: "Invalid transaction id" });
      return;
    }

    const user = (req as any).user;
    if (!user || user.role !== Role.ORGANIZER) {
      res.status(403).json({ message: "Only organizer can reject" });
      return;
    }

    const transaction = await prisma.transactions.findUnique({
      where: { id },
      include: {
        events:            true,
        transaction_items: true,
      },
    });

    if (!transaction) {
      res.status(404).json({ message: "Transaction not found" });
      return;
    }
    if (transaction.events?.organizer_id !== user.id) {
      res.status(403).json({ message: "Forbidden" });
      return;
    }
    if (transaction.status !== TransactionStatus.WAITING_FOR_ADMIN_CONFIRMATION) {
      res.status(400).json({
        message: "Only transactions waiting for confirmation can be rejected",
      });
      return;
    }

    await rollbackTransaction(transaction);

    const updated = await prisma.transactions.update({
      where: { id },
      data:  { status: TransactionStatus.REJECTED },
    });

    res.status(200).json({ message: "Transaction rejected", data: updated });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

//////////////////////////////////////////////////
// ✅ CANCEL TRANSACTION (CUSTOMER)
// WAITING_FOR_PAYMENT → CANCELED
//////////////////////////////////////////////////
export const cancelTransaction = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = sanitizeNumber(req.params.id);
    if (!id) {
      res.status(400).json({ message: "Invalid transaction id" });
      return;
    }

    const user = (req as any).user;
    if (!user || user.role !== Role.CUSTOMER) {
      res.status(403).json({ message: "Only customer can cancel transaction" });
      return;
    }

    const transaction = await prisma.transactions.findUnique({
      where: { id },
      include: { transaction_items: true },
    });

    if (!transaction) {
      res.status(404).json({ message: "Transaction not found" });
      return;
    }
    if (transaction.user_id !== user.id) {
      res.status(403).json({ message: "Forbidden" });
      return;
    }
    if (
    transaction.status !== "WAITING_FOR_PAYMENT" &&
    transaction.status !== "WAITING_FOR_ADMIN_CONFIRMATION"
    ) {
      res.status(400).json({
        message: "This transaction cannot be cancelled",
      });
    }

    await rollbackTransaction(transaction);

    const updated = await prisma.transactions.update({
      where: { id },
      data:  { status: TransactionStatus.CANCELED },
    });

    res.status(200).json({ message: "Transaction cancelled", data: updated });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

//////////////////////////////////////////////////
// 🔧 HELPER: ROLLBACK TRANSACTION
// Used by: reject, cancel, cron expiry
// Restores: ticket sold count, coupon, voucher, points
//////////////////////////////////////////////////
export const rollbackTransaction = async (transaction: {
  id:            number;
  user_id:       number | null;
  coupon_id:     number | null;
  voucher_id:    number | null;
  points_used:   number | null;
  transaction_items: { ticket_id: number | null; quantity: number | null }[];
}): Promise<void> => {
  // Restore ticket sold count
  for (const item of transaction.transaction_items) {
    if (!item.ticket_id) continue;
    await prisma.tickets.update({
      where: { id: item.ticket_id },
      data:  { sold: { decrement: item.quantity || 0 } },
    });
  }

  // Restore coupon
  if (transaction.coupon_id) {
    await prisma.coupons.update({
      where: { id: transaction.coupon_id },
      data:  { is_used: false },
    });
  }

  // Restore voucher quota
  if (transaction.voucher_id) {
  const voucher =
    await prisma.vouchers.findUnique({
      where: {
        id: transaction.voucher_id,
      },
    });

  if (
    voucher &&
    (voucher.used_count ?? 0) > 0
  ) {
    await prisma.vouchers.update({
      where: {
        id: transaction.voucher_id,
      },
      data: {
        used_count: {
          decrement: 1,
        },
      },
    });
  }
}

  // Restore points balance
  if (transaction.points_used && transaction.points_used > 0 && transaction.user_id) {
    await prisma.users.update({
      where: { id: transaction.user_id },
      data:  { points_balance: { increment: transaction.points_used } },
    });
  }
};