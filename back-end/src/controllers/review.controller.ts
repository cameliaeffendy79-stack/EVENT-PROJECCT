import { Request, Response } from "express";
import prisma from "../prisma/client";
import { Role } from "@prisma/client";
import { sanitizeText, sanitizeNumber } from "../helpers/sanitize";

interface AuthenticatedRequest extends Request {
  user?: { id: number; role: Role };
}

// ✅ CREATE REVIEW (Khusus Customer)
export const createReview = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const user = req.user;
    
    // Validasi Role Customer
    if (!user || user.role !== Role.CUSTOMER) {
      res.status(403).json({ message: "Forbidden: Only customers can create reviews" });
      return;
    }

    const event_id = sanitizeNumber(Number(req.body.event_id));
    const rating = sanitizeNumber(Number(req.body.rating));
    const comment = sanitizeText(req.body.comment);

    if (!event_id || !rating) {
      res.status(400).json({ message: "Event ID and Rating are required" });
      return;
    }

    if (rating < 1 || rating > 5) {
      res.status(400).json({ message: "Rating must be between 1 and 5" });
      return;
    }

    const event = await prisma.events.findUnique({ 
      where: { id: event_id },
      select: { end_date: true }
    });

    if (!event) {
      res.status(404).json({ message: "Event not found" });
      return;
    }

    if (new Date() < new Date(event.end_date!)) {
      res.status(400).json({ message: "Review can only be submitted after the event ends" });
      return;
    }

    const transaction = await prisma.transactions.findFirst({
      where: { user_id: user.id, event_id, status: 'DONE' }
    });

    if (!transaction) {
      res.status(403).json({ message: "Only attendees who completed the transaction can leave a review" });
      return;
    }

    

    const existingReview = await prisma.reviews.findFirst({
      where: {
        user_id: user.id,
        event_id: event_id
      }
    });

    if (existingReview) {
      res.status(400).json({ message: "You have already reviewed this event" });
      return;
    }

    const review = await prisma.reviews.create({
      data: {
        user_id: user.id,
        event_id,
        rating,
        comment: comment || ""
      }
    });

    res.status(201).json({ message: "Review submitted successfully", data: review });
  } catch (error: any) {
    // Safety net jika race condition terjadi (P2002 adalah error untuk constraint unique)
    if (error.code === 'P2002') {
      res.status(400).json({ message: "You have already reviewed this event" });
    } else {
      res.status(500).json({ message: error.message || "Failed to create review" });
    }
  }
};

// ✅ GET LATEST REVIEWS (Public - For Landing Page)
//////////////////////////////////////////////////
export const getLatestReviews = async (req: Request, res: Response): Promise<void> => {
  try {
    // Kita ambil misalnya 6 ulasan terbaru dari semua event
    const limit = Number(req.query.limit) || 6;

    const reviews = await prisma.reviews.findMany({
      take: limit,
      orderBy: { created_at: "desc" }, // Ulasan paling baru
      include: {
        users: { 
          select: { name: true, profile_picture: true } 
        },
        events: {
          select: { title: true }
        }
      },
    });

    res.status(200).json({ 
      message: "Latest reviews fetched successfully", 
      data: reviews 
    });
  } catch (error: any) {
    res.status(500).json({ message: "Error fetching latest reviews" });
  }
};


// ✅ GET REVIEWS BY EVENT (Public)
//////////////////////////////////////////////////
export const getReviewsByEvent = async (req: Request, res: Response): Promise<void> => {
  try {
    const eventId = sanitizeNumber(Number(req.params.eventId));
    // Paginasi: default page 1, limit 10
    const page = Math.max(1, sanitizeNumber(Number(req.query.page)) || 1);
    const limit = Math.max(1, sanitizeNumber(Number(req.query.limit)) || 10);
    const skip = (page - 1) * limit;

    const reviews = await prisma.reviews.findMany({
      where: { event_id: eventId },
      include: {
        users: { select: { name: true, profile_picture: true } }
      },
      orderBy: { created_at: "desc" },
      skip,
      take: limit,
    });

    const total = await prisma.reviews.count({ where: { event_id: eventId } });

    res.status(200).json({
      message: "Reviews fetched successfully",
      data: reviews,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }
    });
  } catch (error: any) {
    res.status(500).json({ message: "Error fetching reviews" });
  }
};

//////////////////////////////////////////////////
// ✅ GET MY REVIEWS (Khusus Customer)
export const getMyReviews = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const user = req.user;

    // Validasi Role Customer
    if (!user || user.role !== Role.CUSTOMER) {
      res.status(403).json({ message: "Forbidden: Only customers can access their reviews" });
      return;
    }

    const reviews = await prisma.reviews.findMany({
      where: { user_id: user.id },
      include: {
        events: { select: { title: true, images: true } }
      },
      orderBy: { created_at: "desc" }
    });

    res.status(200).json({ message: "My reviews fetched", data: reviews });
  } catch (error: any) {
    res.status(500).json({ message: "Error fetching my reviews" });
  }
};

//////////////////////////////////////////////////
// ✅ DELETE REVIEW (Security: Must match owner & Customer role)
export const deleteReview = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const reviewId = sanitizeNumber(Number(req.params.id));
    const user = req.user;

    // Validasi Role Customer
    if (!user || user.role !== Role.CUSTOMER) {
      res.status(403).json({ message: "Forbidden: Only customers can delete reviews" });
      return;
    }

    const review = await prisma.reviews.findUnique({ where: { id: reviewId } });

    if (!review) {
      res.status(404).json({ message: "Review not found" });
      return;
    }

    // Security Check: Hanya pemilik review yang bisa hapus
    if (review.user_id !== user.id) {
      res.status(403).json({ message: "Unauthorized: You can only delete your own reviews" });
      return;
    }

    await prisma.reviews.delete({ where: { id: reviewId } });

    res.status(200).json({ message: "Review deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ message: "Error deleting review" });
  }
};

//////////////////////////////////////////////////
// ✅ GET ORGANIZER REVIEWS
// Mengambil semua review dari event-event yang dibuat oleh organizer tersebut
//////////////////////////////////////////////////
export const getOrganizerReviews = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const user = req.user;

    // 1. Validasi Role Organizer
    if (!user || user.role !== Role.ORGANIZER) {
      res.status(403).json({ message: "Forbidden: Only organizers can access this data" });
      return;
    }

    // 2. Ambil semua review yang event-nya dimiliki oleh organizer ini
    const reviews = await prisma.reviews.findMany({
  where: {
    events: {
      organizer_id: user.id // Filter berdasarkan ID organizer
    }
  },
  include: {
    users: { select: { name: true, profile_picture: true } },
    events: { select: { title: true } } // Harus ada ini agar r.events.title terbaca
  },
  orderBy: { created_at: "desc" }
});

    res.status(200).json({ 
      message: "Organizer reviews fetched successfully", 
      data: reviews 
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message || "Error fetching organizer reviews" });
  }
};

// ✅ UPDATE REVIEW (Security: Must match owner & Customer role)
export const updateReview = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const reviewId = sanitizeNumber(Number(req.params.id));
    const user = req.user;
    const { rating, comment } = req.body;

    // 1. Validasi Role
    if (!user || user.role !== Role.CUSTOMER) {
      res.status(403).json({ message: "Forbidden: Only customers can update reviews" });
      return;
    }

    // 2. Cari Review
    const review = await prisma.reviews.findUnique({ where: { id: reviewId } });
    if (!review) {
      res.status(404).json({ message: "Review not found" });
      return;
    }

    // 3. Security Check: Hanya pemilik review yang bisa edit
    if (review.user_id !== user.id) {
      res.status(403).json({ message: "Unauthorized: You can only update your own reviews" });
      return;
    }

    // 4. Validasi input rating jika dikirim
    if (rating !== undefined && (rating < 1 || rating > 5)) {
      res.status(400).json({ message: "Rating must be between 1 and 5" });
      return;
    }

    // 5. Update
    const updatedReview = await prisma.reviews.update({
      where: { id: reviewId },
      data: {
        rating: sanitizeNumber(Number(rating)),
        comment: sanitizeText(comment)
      }
    });

    res.status(200).json({ message: "Review updated successfully", data: updatedReview });
  } catch (error: any) {
    res.status(500).json({ message: "Error updating review" });
  }
};