import {
  Request,
  Response,
  NextFunction,
} from "express";

import { ZodObject } from "zod";

export const validate = (schema: ZodObject) => (req: Request, res: Response, next: NextFunction) => {
  if (req.body.tickets && typeof req.body.tickets === 'string') {
    try { req.body.tickets = JSON.parse(req.body.tickets); } catch (e) {}
  }
  const result = schema.safeParse(req.body);
  
  if (!result.success) {
    
    
    return res.status(400).json({ 
      message: "Validation error", 
      details: result.error.flatten().fieldErrors 
    });
  }
  next();
};