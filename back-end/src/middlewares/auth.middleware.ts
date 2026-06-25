import {
  Request,
  Response,
  NextFunction,
} from "express";

import jwt from "jsonwebtoken";
import { Role } from "@prisma/client";

export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    role: Role;
  };
}

// Samakan fallback-nya dengan controller
const JWT_SECRET = process.env.JWT_SECRET || "your_jwt_secret_key";

export function authMiddleware(
  req: AuthenticatedRequest, // Ganti Request jadi AuthenticatedRequest
  res: Response,
  next: NextFunction
): void {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, JWT_SECRET) as { id: number; role: Role };

    req.user = decoded; // Sekarang tidak perlu (req as any)
    next();
  } catch (error) {
    res.status(401).json({ message: "Invalid token" });
  }
}

export function verifyRole(allowedRoles: Role[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      // 1. Ambil token dari Authorization Header
      const authHeader = req.headers.authorization;
      const token = authHeader && authHeader.split(" ")[1];

      if (!token) {
        res.status(401).json({ message: "Access token missing. Authorization denied." });
        return;
      }

      // 2. Verifikasi dan ekstrak data token
      const decoded = jwt.verify(token, JWT_SECRET) as { id: number; role: Role };
      
      // Simpan data user ke request object agar controller bisa membaca data id & role
      (req as any).user = decoded;

      // 🛑 3. NEGATIVE PATH PROTECTION
      // Jika role user saat ini (misal: CUSTOMER) tidak ada di dalam array allowedRoles (misal: [Role.ORGANIZER])
      if (!allowedRoles.includes(decoded.role)) {
        res.status(403).json({ 
          message: "Access Denied: Customer unauthorized to bypass or access Organizer dashboard routes." 
        });
        return;
      }

      // Jika lolos semua validasi role, teruskan ke Controller berikutnya
      next();
    } catch (error) {
      res.status(401).json({ message: "Invalid or expired session token." });
    }
  };
}