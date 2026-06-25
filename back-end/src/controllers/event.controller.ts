import { Request, Response } from "express";
import prisma from "../prisma/client";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { Role, Prisma } from "@prisma/client";
import { uploadBufferToCloudinary } from "../middlewares/upload.middleware";
import { sanitizeText, sanitizeNumber } from "../helpers/sanitize";

// Interface untuk Request dengan Autentikasi (Strict Mode)
interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    role: Role;
  };
}


// ✅ GET ALL EVENTS (Search, Filter & Upcoming)

export const getEvents = async (req: Request, res: Response): Promise<void> => {
  try {
    const search = req.query.search ? sanitizeText(req.query.search as string) : undefined;
    const category = req.query.category ? sanitizeText(req.query.category as string) : undefined;
    const location = req.query.location ? sanitizeText(req.query.location as string) : undefined;

    // Build query conditions secara aman dengan strict typing
    const whereCondition: Prisma.eventsWhereInput = {};

    if (search) {
      whereCondition.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    if (category) {
      whereCondition.category = { equals: category, mode: "insensitive" };
    }

    if (location) {
      whereCondition.location = { equals: location, mode: "insensitive" };
    }

    // Edge Case & Happy Path: Hanya tampilkan event yang belum selesai (Upcoming)
    whereCondition.end_date = { gte: new Date() };

    const now = new Date();

    const events = await prisma.events.findMany({
      where: whereCondition,
      include: {
        users: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },

        tickets: true,

        vouchers: {
          where: {
            start_date: {
              lte: now,
            },
            end_date: {
              gte: now,
            },
          },

          select: {
            id: true,
            code: true,
            discount_amount: true,
            quota: true,
            used_count: true,
          },
        },
      },
      orderBy: {
        start_date: "asc",
      },
    });

    const formattedEvents = events.map((event) => ({
      ...event,

      vouchers: event.vouchers.filter(
        (voucher) =>
          (voucher.used_count ?? 0) <
          (voucher.quota ?? 0)
      ),
    }));

    // Negative Path: Jika kosong, return array [] dengan status 200 agar frontend bisa handle empty UI state
    res.status(200).json({
      message: "Events fetched successfully",
      data: formattedEvents,
    });
  } catch (error: any) {
    res.status(500).json({
      message: error.message || "Error fetching events",
    });
  }
};

//////////////////////////////////////////////////
// ✅ GET EVENT BY ID
//////////////////////////////////////////////////
export const getEventById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = sanitizeNumber(Number(req.params.id));
    const user = req.user;

    if (!id || isNaN(id)) {
      res.status(400).json({ message: "Invalid event ID" });
      return;
    }

    const event = await prisma.events.findUnique({
      where: { id },
      include: {
        users: {
          select: { id: true, name: true, email: true },
        },
        tickets: true,
      },
    });

    if (!event) {
      res.status(404).json({ message: "Event not found" });
      return;
    }

    if (user?.role === Role.ORGANIZER && event.organizer_id !== user.id) {
      res.status(403).json({ message: "Unauthorized: You can only view your own events" });
      return;
    }

    res.status(200).json({
      message: "Event fetched successfully",
      data: event,
    });
  } catch (error: any) {
    res.status(500).json({
      message: error.message || "Error fetching event",
    });
  }
};

//////////////////////////////////////////////////
// ✅ CREATE EVENT (Max 3 Images, Sanitized, Pricing validation)

//////////////////////////////////////////////////
export const createEvent = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const user = req.user;

    if (!user || user.role !== Role.ORGANIZER) {
      res.status(403).json({ message: "Only organizer can create event" });
      return;
    }

    const {
      title, description, start_date, end_date,
      category, location, venue_name, venue_address,
      latitude, longitude, tickets, 
    } = req.body;

    // Sanitasi semua teks input
    const cleanTitle = sanitizeText(title);
    const cleanDescription = sanitizeText(description);
    const cleanCategory = sanitizeText(category);
    const cleanLocation = sanitizeText(location);
    const cleanVenueName = sanitizeText(venue_name);
    const cleanVenueAddress = sanitizeText(venue_address);

    if (!cleanTitle || cleanTitle.length < 3) {
      res.status(400).json({ message: "Title must be at least 3 characters" });
      return;
    }

    
    const now = new Date();
    if (!start_date || !end_date) {
      res.status(400).json({ message: "Start date and end date are required" });
      return;
    }

    if (new Date(start_date) < now) {
      res.status(400).json({ message: "Event start date cannot be in the past" });
      return;
    }

    if (new Date(start_date) >= new Date(end_date)) {
      res.status(400).json({ message: "End date must be after start date" });
      return;
    }

    // 📸 Fitur Tambahan: Handle Upload File Gambar (Maksimal 3 Foto)
    let uploadedImagesUrls: string[] = [];
    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
      const limitedFiles = (req.files as Express.Multer.File[]).slice(0, 3);
      const uploadPromises = limitedFiles.map((file) =>
        uploadBufferToCloudinary(file.buffer, "events")
      );
      uploadedImagesUrls = await Promise.all(uploadPromises);
    }

    // Parsing data tiket jika dikirim sebagai string multipart-form
    let parsedTickets = tickets;
    if (typeof tickets === "string") {
      try {
        parsedTickets = JSON.parse(tickets);
      } catch (e) {
        parsedTickets = [];
      }
    }

    if (!Array.isArray(parsedTickets) || parsedTickets.length === 0) {
      res.status(400).json({ message: "At least one ticket type is required" });
      return;
    }

    // ⚠️ Negative Path: Validasi Pricing (Paid vs Free) & Jumlah Kursi (Quota)
    const sanitizedTicketsData = parsedTickets.map((t: any) => {
      const price = sanitizeNumber(t.price) ?? 0;
      const quota = sanitizeNumber(t.quota) ?? 0;

      if (price < 0 || quota <= 0) {
        throw new Error("Invalid price or quota configuration for tickets. Quota must be > 0 and Price must be >= 0");
      }

      return {
        name: sanitizeText(t.name) || "General Admission",
        price: price,
        quota: quota,
        sold: 0
      };
    });

    // Penyimpanan ke Database sesuai skema prisma (Mendukung UTC Default)
    const event = await prisma.events.create({
      data: {
        title: cleanTitle,
        description: cleanDescription,
        start_date: new Date(start_date),
        end_date: new Date(end_date),
        category: cleanCategory,
        location: cleanLocation,
        venue_name: cleanVenueName,
        venue_address: cleanVenueAddress,
        // Cast ke Prisma.Decimal agar tidak crash di strict mode
        latitude: latitude ? new Prisma.Decimal(sanitizeNumber(Number(latitude)) ?? 0) : undefined,
        longitude: longitude ? new Prisma.Decimal(sanitizeNumber(Number(longitude)) ?? 0) : undefined,
        organizer_id: user.id,
        images: uploadedImagesUrls as Prisma.InputJsonValue, // ✅ Lolos Validasi Tipe Json Prisma
        tickets: {
          create: sanitizedTicketsData,
        },
      },
      include: {
        tickets: true,
      },
    });

    res.status(201).json({
      message: "Event created successfully",
      data: event,
    });
  } catch (error: any) {
    res.status(400).json({
      message: error.message || "Error creating event",
    });
  }
};

//////////////////////////////////////////////////
// ✅ UPDATE EVENT
//////////////////////////////////////////////////
export const updateEvent = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = sanitizeNumber(Number(req.params.id));
    const user = req.user;

    if (!id || isNaN(id)) {
      res.status(400).json({ message: "Invalid event ID" });
      return;
    }

    const event = await prisma.events.findUnique({ where: { id } });

    if (!event) {
      res.status(404).json({ message: "Event not found" });
      return;
    }

    if (!user || user.role !== Role.ORGANIZER || event.organizer_id !== user.id) {
      res.status(403).json({ message: "Unauthorized to update this event" });
      return;
    }

    const {
      title, description, start_date, end_date,
      category, location, venue_name, venue_address,
      latitude, longitude, existing_images,
    } = req.body;

    // Logika penggabungan file gambar lama & baru (Maksimal 3)
    let finalImages: string[] = [];
    if (existing_images) {
      finalImages = Array.isArray(existing_images) ? existing_images : [existing_images];
    }

    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
      const uploadPromises = (req.files as Express.Multer.File[]).map((file) =>
        uploadBufferToCloudinary(file.buffer, "events")
      );
      const newUrls = await Promise.all(uploadPromises);
      finalImages = [...finalImages, ...newUrls];
    }
    finalImages = finalImages.slice(0, 3);

    const updated = await prisma.events.update({
      where: { id },
      data: {
        title: title ? sanitizeText(title) : undefined,
        description: description ? sanitizeText(description) : undefined,
        category: category ? sanitizeText(category) : undefined,
        location: location ? sanitizeText(location) : undefined,
        venue_name: venue_name ? sanitizeText(venue_name) : undefined,
        venue_address: venue_address ? sanitizeText(venue_address) : undefined,
        latitude: latitude ? new Prisma.Decimal(sanitizeNumber(Number(latitude)) ?? 0) : undefined,
        longitude: longitude ? new Prisma.Decimal(sanitizeNumber(Number(longitude)) ?? 0) : undefined,
        images: finalImages as Prisma.InputJsonValue, // ✅ Lolos Validasi Tipe Json Prisma
        start_date: start_date ? new Date(start_date) : undefined,
        end_date: end_date ? new Date(end_date) : undefined,
        updated_at: new Date()
      },
    });

    res.status(200).json({ message: "Event updated successfully", data: updated });
  } catch (error: any) {
    res.status(500).json({ message: error.message || "Failed to update event" });
  }
};

//////////////////////////////////////////////////
// ✅ DELETE EVENT
//////////////////////////////////////////////////
export const deleteEvent = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = sanitizeNumber(Number(req.params.id));
    const user = req.user;

    if (!id || isNaN(id)) {
      res.status(400).json({ message: "Invalid event ID" });
      return;
    }

    const event = await prisma.events.findUnique({ where: { id } });

    if (!event) {
      res.status(404).json({ message: "Event not found" });
      return;
    }

    if (!user || user.role !== Role.ORGANIZER || event.organizer_id !== user.id) {
      res.status(403).json({ message: "Forbidden" });
      return;
    }

    await prisma.events.delete({ where: { id } });

    res.status(200).json({ message: "Event deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};



export const getMyEvents = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const user = req.user;

    if (!user || user.role !== Role.ORGANIZER) {
      res.status(403).json({ message: "Forbidden: Only organizers can access this" });
      return;
    }

    const myEvents = await prisma.events.findMany({
      where: {
        organizer_id: user.id,
      },
      include: {
        tickets: true,
      },
      orderBy: {
        created_at: "desc",
      },
    });

    res.status(200).json({
      message: "Your events fetched successfully",
      data: myEvents,
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message || "Error fetching your events" });
  }
};