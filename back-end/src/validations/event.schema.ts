import { z } from "zod";

export const ticketSchema = z.object({
  name: z.string().min(1, "Ticket name is required"),

  price: z.coerce.number().min(0, "Price cannot be negative"),
  quota: z.coerce.number().int().min(1,"Quota must be at least 1"),
});

export const createEventSchema =
  z.object({
    title: z.string().min(3),

    description:
      z.string().optional(),

    start_date: z.string(),

    end_date: z.string(),

    category:
      z.string().optional(),

    location:
      z.string().optional(),

    venue_name:
      z.string().optional(),

    venue_address:
      z.string().optional(),

    latitude:
      z.number().nullable().optional(),

    longitude:
      z.number().nullable().optional(),

    tickets: z
      .array(ticketSchema)
      .optional(),
  });