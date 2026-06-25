import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import eventRoutes from "./routes/event.routes";
import authRoutes from "./routes/auth.routes";
import transactionRoutes from "./routes/transaction.routes";
import "./cron/pointExpiration.cron";
import userRoutes from "./routes/user.routes";
import pointRoutes from "./routes/point.routes";
import couponsRoutes from "./routes/coupon.routes";
import voucherRouter from "./routes/voucher.route";
import reviewRoutes from "./routes/review.routes";


dotenv.config();

const app = express();

app.use(express.json({ limit: '10mb' }));



app.use(cors({ origin: "http://localhost:5173" }));
app.use("/uploads", express.static("uploads"));



app.use("/events", eventRoutes);
app.use("/auth", authRoutes);
app.use("/transactions", transactionRoutes);
app.use("/points", pointRoutes);
app.use("/coupons", couponsRoutes);
app.use("/users", userRoutes);
app.use("/vouchers", voucherRouter);
app.use("/reviews", reviewRoutes);

export default app;