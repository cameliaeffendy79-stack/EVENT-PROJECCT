import { Request, Response } from "express";
import prisma from "../prisma/client";

export const getMyCoupons = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as any).user.id;

    const coupons =
      await prisma.coupons.findMany({
        where: {
          user_id: userId,
          is_used: false,
          expired_at: {
            gt: new Date(),
          },
        },
      });

    return res.status(200).json({
      success: true,
      data: coupons,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to get coupons",
    });
  }
};