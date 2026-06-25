import { Request, Response } from "express";
import prisma from "../prisma/client";
import { Role } from "@prisma/client";
import { sanitizeNumber } from "../helpers/sanitize";

// Interface untuk Request dengan Autentikasi JWT
interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    role: Role;
  };
}

// ✅ Helper: Field selection untuk Voucher response
const voucherSelect = {
  id: true,
  code: true,
  event_id: true,
  discount_amount: true,
  start_date: true,
  end_date: true,
  quota: true,
  used_count: true,
};

//////////////////////////////////////////////////
// ✅ 1. CREATE EVENT VOUCHER (Organizer Only)
//////////////////////////////////////////////////
export const createVoucherController = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const user = req.user;
    const eventId = sanitizeNumber(Number(req.params.eventId));
    
    // 1. Validasi Akses
    if (!user || user.role !== Role.ORGANIZER) {
      res.status(403).json({ message: "Only organizers can create vouchers" });
      return;
    }

    const { code, discount_amount, start_date, end_date, quota } = req.body;

    // 2. Validasi Input Dasar (include code validation)
    if (!code || !code.trim() || !discount_amount || !start_date || !end_date || !quota) {
      res.status(400).json({ message: "Semua field wajib diisi: code, discount_amount, start_date, end_date, quota" });
      return;
    }

    // 3. Validasi Logika Tanggal (Mencegah masa lalu atau tanggal salah)
    const now = new Date();
    const startDate = new Date(start_date);
    const endDate = new Date(end_date);

    if (startDate < now) {
      res.status(400).json({ message: "Tanggal mulai voucher tidak boleh di masa lalu" });
      return;
    }

    if (endDate < now) {
      res.status(400).json({ message: "Tanggal kadaluarsa voucher tidak boleh di masa lalu" });
      return;
    }

    if (startDate >= endDate) {
      res.status(400).json({ message: "Tanggal akhir harus setelah tanggal mulai" });
      return;
    }

    // 4. Validasi Kuota
    const cleanQuota = sanitizeNumber(Number(quota));
    if (!cleanQuota || cleanQuota <= 0) {
      res.status(400).json({ message: "Kuota harus lebih besar dari 0" });
      return;
    }

    // 5. Validasi Discount Amount
    const cleanDiscount = sanitizeNumber(Number(discount_amount));
    if (!cleanDiscount || cleanDiscount <= 0) {
      res.status(400).json({ message: "Nominal diskon harus lebih besar dari 0" });
      return;
    }

    // 6. Validasi Event Milik Organizer
    const event = await prisma.events.findUnique({ where: { id: eventId } });
    if (!event || event.organizer_id !== user.id) {
      res.status(404).json({ message: "Event tidak ditemukan atau Anda tidak memiliki akses" });
      return;
    }

    // 7. Cek apakah code voucher sudah ada (unique per event)
    const existingVoucher = await prisma.vouchers.findFirst({
      where: {
        code: code.trim().toUpperCase(),
        event_id: eventId
      }
    });

    if (existingVoucher) {
      res.status(400).json({ message: "Kode voucher sudah ada untuk event ini" });
      return;
    }

    // 8. Simpan Voucher ke Database dengan explicit select
    const voucher = await prisma.vouchers.create({
      data: {
        code: code.trim().toUpperCase(),
        event_id: eventId,
        discount_amount: cleanDiscount,
        start_date: startDate,
        end_date: endDate,
        quota: cleanQuota,
        used_count: 0
      },
      select: voucherSelect
    });

    res.status(201).json({
      message: "Voucher promosi event berhasil dibuat",
      data: voucher,
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Gagal membuat voucher promosi";
    res.status(500).json({ message: errorMessage });
  }
};

//////////////////////////////////////////////////
// ✅ 2. GET VOUCHERS BY EVENT (Public / Customer Checkout)
// Dengan validasi code voucher oleh customer
//////////////////////////////////////////////////
export const getEventVouchersController = async (req: Request, res: Response): Promise<void> => {
  try {
    const eventId = sanitizeNumber(Number(req.params.eventId));
    const now = new Date();

    if (!eventId || isNaN(eventId)) {
      res.status(400).json({ message: "ID event tidak valid" });
      return;
    }

    // Dapatkan semua voucher aktif untuk event ini
    const activeVouchers = await prisma.vouchers.findMany({
      where: {
        event_id: eventId,
        start_date: { lte: now },
        end_date: { gte: now },
      },
      select: voucherSelect,
      orderBy: {
        id: "desc"
      }
    });

    // Filter voucher yang masih memiliki kuota tersedia
    const availableVouchers = activeVouchers.filter(
      (v) => (v.used_count ?? 0) < (v.quota ?? 0)
    );

    res.status(200).json({
      message: "Voucher berhasil diambil",
      data: availableVouchers,
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    console.error("GET EVENT VOUCHERS ERROR:", error);
    res.status(500).json({ message: errorMessage });
  }
};

//////////////////////////////////////////////////
// ✅ 2.5 VALIDATE VOUCHER CODE (Customer menggunakan voucher)
// Customer harus input code voucher untuk menggunakannya
//////////////////////////////////////////////////
export const validateVoucherCodeController = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const user = req.user;

    // ✅ Harus login
    if (!user) {
      res.status(401).json({
        message: "Silakan login terlebih dahulu",
      });
      return;
    }

    const { eventId, code } = req.body;

    if (!eventId || !code || !code.trim()) {
      res.status(400).json({
        message: "Event ID dan kode voucher wajib diisi",
      });
      return;
    }

    const now = new Date();
    const cleanCode = code.trim().toUpperCase();

    // ✅ Cari voucher
    const voucher = await prisma.vouchers.findFirst({
      where: {
        event_id: Number(eventId),
        code: cleanCode,
        start_date: {
          lte: now,
        },
        end_date: {
          gte: now,
        },
      },
      select: voucherSelect,
    });

    if (!voucher) {
      res.status(404).json({
        message: "Kode voucher tidak valid atau sudah kadaluarsa",
      });
      return;
    }

    // ✅ Cek quota
    if (
      (voucher.used_count ?? 0) >=
      (voucher.quota ?? 0)
    ) {
      res.status(400).json({
        message: "Kuota voucher sudah habis",
      });
      return;
    }

    // ✅ Cek apakah user pernah menggunakan voucher ini
    const alreadyUsedVoucher =
      await prisma.transactions.findFirst({
        where: {
          user_id: user.id,
          voucher_id: voucher.id,

          status: {
            notIn: [
              "CANCELED",
              "REJECTED",
            ],
          },
        },
      });

    if (alreadyUsedVoucher) {
      res.status(400).json({
        message:
          "Voucher ini sudah pernah digunakan",
      });
      return;
    }

    res.status(200).json({
      message: "Kode voucher valid",
      data: voucher,
    });
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error
        ? error.message
        : "Internal server error";

    console.error(
      "VALIDATE VOUCHER CODE ERROR:",
      error
    );

    res.status(500).json({
      message: errorMessage,
    });
  }
};

//////////////////////////////////////////////////
// ✅ 3. TERMINATE VOUCHER MANUALLY (Organizer Only)
// Dengan explicit code field selection
//////////////////////////////////////////////////
export const terminateVoucherController = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const user = req.user;
    const voucherId = sanitizeNumber(Number(req.params.voucherId));

    if (!user || user.role !== Role.ORGANIZER) {
      res.status(403).json({ message: "Hanya organizer yang dapat menghapus voucher" });
      return;
    }

    if (!voucherId || isNaN(voucherId)) {
      res.status(400).json({ message: "Parameter ID voucher tidak valid" });
      return;
    }

    // Cari data voucher terlebih dahulu untuk memastikan kepemilikan
    const voucher = await prisma.vouchers.findUnique({
      where: { id: voucherId },
      include: { 
        events: {
          select: { organizer_id: true }
        }
      }
    });

    if (!voucher) {
      res.status(404).json({ message: "Voucher tidak ditemukan" });
      return;
    }

    // Validasi hak kepemilikan (Prevent organizer lain mengakses)
    if (voucher.events?.organizer_id !== user.id) {
      res.status(403).json({ message: "Anda tidak memiliki akses untuk mengelola voucher ini" });
      return;
    }

    // Update end_date menjadi sekarang (soft-delete via expiry)
    const updatedVoucher = await prisma.vouchers.update({
      where: { id: voucherId },
      data: {
        end_date: new Date(),
      },
      select: voucherSelect
    });

    res.status(200).json({
      message: "Voucher berhasil dihentikan",
      data: updatedVoucher,
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    console.error("TERMINATE VOUCHER ERROR:", error);
    res.status(500).json({ message: errorMessage });
  }
};

//////////////////////////////////////////////////
// ✅ 4. GET ALL VOUCHERS BY ORGANIZER (Organizer Dashboard)
// Dengan explicit code field selection
//////////////////////////////////////////////////
export const getOrganizerVouchersController = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const user = req.user;

    if (!user || user.role !== Role.ORGANIZER) {
      res.status(403).json({ message: "Hanya organizer yang dapat melihat data ini" });
      return;
    }

    const vouchers = await prisma.vouchers.findMany({
      where: {
        events: {
          organizer_id: user.id // Filter hanya event milik organizer ini
        }
      },
      select: {
        ...voucherSelect,
        events: {
          select: {
            id: true,
            title: true
          }
        }
      },
      orderBy: {
        id: "desc"
      }
    });

    res.status(200).json({
      message: "Voucher organizer berhasil diambil",
      data: vouchers,
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    console.error("GET ORGANIZER VOUCHERS ERROR:", error);
    res.status(500).json({ message: errorMessage });
  }
};