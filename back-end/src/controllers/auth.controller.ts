import { Request, Response } from "express";
import prisma from "../prisma/client";
import { Role } from "@prisma/client";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { resetPasswordEmailTemplate } from "../templates/resetPasswordEmail";
import { sendResetPasswordEmail } from "../services/email.service";
import { sendWelcomeEmail } from "../templates/sendWelcomeEmail";
import { sanitizeText, sanitizeEmail, sanitizeUrl } from "../helpers/sanitize";

const JWT_SECRET = process.env.JWT_SECRET || "your_jwt_secret_key";

const generateUniqueReferralCode = (): string => {
  return "REF-" + Math.random().toString(36).substring(2, 8).toUpperCase();
};

//////////////////////////////////////////////////
// ✅ REGISTER

export async function registerController(req: Request, res: Response): Promise<Response | void> {
  try {
    // 🔧 FIX: frontend (Register.tsx) mengirim field "referred_by_code",
    // sebelumnya controller membaca "referral_code_input" (tidak pernah match -> reward tidak pernah jalan)
    const { password, role, referred_by_code } = req.body;

    // Sanitasi semua data masukan string
    const cleanName = sanitizeText(req.body.name);
    const cleanEmail = sanitizeEmail(req.body.email)?.toLowerCase();
    const cleanReferralInput = referred_by_code
      ? sanitizeText(referred_by_code).toUpperCase().trim()
      : undefined;

    if (!cleanEmail || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    // Cek apakah email sudah terdaftar sebelumnya
    const existingUser = await prisma.users.findUnique({
      where: { email: cleanEmail },
    });

    if (existingUser) {
      return res.status(400).json({ message: "Email is already registered" });
    }

    let referrerId: number | null = null;

    if (cleanReferralInput) {
      // 🔍 Negative Path: Cari apakah kode referral terdaftar di database
      const referrer = await prisma.users.findUnique({
        where: { referral_code: cleanReferralInput },
      });

      if (!referrer) {
        return res.status(400).json({ message: "Referral code not found. Registration rejected." });
      }

      referrerId = referrer.id;
    }

    // Hash password demi keamanan standard industri
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Otomatis buat kode referral unik permanen bagi user baru ini
    const newUserReferralCode = generateUniqueReferralCode();

    // Jalankan Prisma $transaction untuk menjamin atomisitas data (Happy Path Reward System)
    const result = await prisma.$transaction(async (tx) => {
      // 1. Buat record user baru
      const newUser = await tx.users.create({
        data: {
          name: cleanName,
          email: cleanEmail,
          password: hashedPassword,
          role: role === "ORGANIZER" ? Role.ORGANIZER : Role.CUSTOMER,
          referral_code: newUserReferralCode, // Permanent & Unique
          referred_by_id: referrerId,
          points_balance: 0,
        },
      });

      // ⚠️ Edge Case Security: Deteksi jika ada trik memanipulasi self-referral secara ilegal
      if (referrerId && newUser.id === referrerId) {
        throw new Error("Self-referral trick is strictly prohibited");
      }

      // 🎁 Reward Logic: Jika mendaftar menggunakan referral valid
      if (referrerId) {
        const threeMonthsFromNow = new Date();
        threeMonthsFromNow.setMonth(threeMonthsFromNow.getMonth() + 3);

        // Berikan kupon diskon bagi User baru yang berlaku selama 3 bulan
        await tx.coupons.create({
          data: {
            user_id: newUser.id,
            discount_amount: 25000, // Nominal diskon standard pendaftaran
            expired_at: threeMonthsFromNow,
            is_used: false,
          },
        });

        // Berikan 10.000 poin kepada referrer yang berlaku tepat 3 bulan
        await tx.points.create({
          data: {
            user_id: referrerId,
            amount: 10000,
            expired_at: threeMonthsFromNow,
            is_used: false,
          },
        });

        // 🔧 FIX: increment atomic langsung di level DB, hindari race condition
        // dari pola read-then-write (findUnique lalu update manual) yang dipakai sebelumnya.
        await tx.users.update({
          where: { id: referrerId },
          data: { points_balance: { increment: 10000 } },
        });
      }

      return newUser;
    });

    // Kirim email selamat bergabung secara asinkron tanpa menahan response HTTP
    sendWelcomeEmail(result.email, result.name || "User").catch((err) =>
      console.error("Failed to send welcome email:", err)
    );

    return res.status(201).json({
      message: "Register success",
      data: {
        id: result.id,
        name: result.name,
        email: result.email,
        role: result.role,
        referral_code: result.referral_code,
      },
    });
  } catch (error: any) {
    console.error("REGISTER ERROR:", error);
    return res.status(error.message.includes("trick") ? 400 : 500).json({
      message: error.message || "Internal server error",
    });
  }
}

//////////////////////////////////////////////////
// ✅ LOGIN
//////////////////////////////////////////////////
export async function loginController(req: Request, res: Response): Promise<Response | void> {
  try {
    const { password } = req.body;
    const cleanEmail = sanitizeEmail(req.body.email)?.toLowerCase();

    if (!cleanEmail || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await prisma.users.findUnique({
      where: { email: cleanEmail },
    });

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Enkripsi Payload User ke dalam JWT untuk keperluan Role-Based Access Control (RBAC)
    const token = jwt.sign(
      { id: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: "24h" }
    );

    return res.status(200).json({
      message: "Login success",
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
    });
  } catch (error: any) {
    console.error("LOGIN ERROR:", error);
    return res.status(500).json({
      message: error.message || "Internal server error",
    });
  }
}

//////////////////////////////////////////////////
// ✅ GET CURRENT USER
//////////////////////////////////////////////////
export const getMeController = async (req: Request, res: Response): Promise<Response | void> => {
  try {
    const userId = (req as any).user?.id;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized token missing" });
    }

    const user = await prisma.users.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        profile_picture: true,
        referral_code: true,
        points_balance: true,
      },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({ data: user });
  } catch (error: any) {
    console.error("GET ME ERROR:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

//////////////////////////////////////////////////
// ✅ UPDATE PROFILE (Sanitized & Safe From Modifying Referral Code)
//////////////////////////////////////////////////
export const updateProfileController = async (req: Request, res: Response): Promise<Response | void> => {
  try {
    console.log("BODY:", req.body);
    const userId = (req as any).user?.id;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { name, profile_picture } = req.body;

    const updatedUser = await prisma.users.update({
      where: { id: userId },
      data: {
        ...(name && { name: sanitizeText(name) }),
        ...(profile_picture && { profile_picture: sanitizeUrl(profile_picture) }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        profile_picture: true,
        referral_code: true,
        points_balance: true,
      },
    });

    return res.status(200).json({
      message: "Profile updated successfully",
      data: updatedUser,
    });
  } catch (error: any) {
    console.error("UPDATE PROFILE ERROR:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

//////////////////////////////////////////////////
// ✅ CHANGE PASSWORD
//////////////////////////////////////////////////
export const changePasswordController = async (req: Request, res: Response): Promise<Response | void> => {
  try {
    const userId = (req as any).user?.id;
    const { oldPassword, newPassword } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!oldPassword || !newPassword) {
      return res.status(400).json({ message: "Old password and new password are required" });
    }

    const user = await prisma.users.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isPasswordValid = await bcrypt.compare(oldPassword, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ message: "Old password is incorrect" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.users.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    return res.status(200).json({ message: "Password changed successfully" });
  } catch (error: any) {
    console.error("CHANGE PASSWORD ERROR:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

//////////////////////////////////////////////////
// ✅ DELETE ACCOUNT
//////////////////////////////////////////////////
export const deleteAccountController = async (req: Request, res: Response): Promise<Response | void> => {
  try {
    const userId = (req as any).user?.id;
    const { password } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const user = await prisma.users.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(400).json({ message: "Wrong password" });
    }

    await prisma.users.delete({
      where: { id: userId },
    });

    return res.status(200).json({ message: "Account deleted successfully" });
  } catch (error: any) {
    console.error("DELETE ACCOUNT ERROR:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};


export const forgotPasswordController = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    const user = await prisma.users.findUnique({ where: { email } });

    if (!user) {
      return res.status(404).json({ message: "Email not found" });
    }

    const secret = process.env.JWT_SECRET || "your_jwt_secret_key";

    const token = jwt.sign({ id: user.id }, secret, { expiresIn: "15m" });
    const resetLink = `http://localhost:5173/reset-password/${token}`;
    
    // Debugging: Coba log ke terminal sebelum kirim
    console.log("Attempting to send email to:", user.email);

    await sendResetPasswordEmail(user.email, user.name || "User", resetLink);

    return res.status(200).json({ message: "Reset link has been sent" });
  } catch (error: any) {
    console.error("FORGOT PASSWORD ERROR:", error);
    // Kirim pesan error asli ke client untuk debugging sementara
    return res.status(500).json({ message: error.message || "Internal server error" });
  }
};

// 2. Reset Password (Update ke DB)
export const resetPasswordController = async (req: Request, res: Response) => {
  try {
    const { token, newPassword } = req.body;

    // Gunakan fallback yang sama agar konsisten dengan authMiddleware
    const secret = process.env.JWT_SECRET || "your_jwt_secret_key";
    
    // 1. Verifikasi token menggunakan secret yang konsisten
    const decoded: any = jwt.verify(token, secret);
    
    // 2. AMBIL USER TERBARU DARI DB
    const user = await prisma.users.findUnique({ where: { id: decoded.id } });
    if (!user) return res.status(404).json({ message: "User not found" });

    // 3. CEK PASSWORD LAMA (Mencegah user menggunakan password yang sama)
    const isSamePassword = await bcrypt.compare(newPassword, user.password);
    if (isSamePassword) {
      return res.status(400).json({ message: "New password cannot be the same as the old one" });
    }
    
    // 4. Hash password baru
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    // 5. Update di database
    await prisma.users.update({
      where: { id: user.id },
      data: { password: hashedPassword }
    });

    return res.status(200).json({ message: "Password updated successfully" });
  } catch (error) {
    console.error("RESET PASSWORD ERROR:", error);
    return res.status(400).json({ message: "Invalid or expired token" });
  }
};