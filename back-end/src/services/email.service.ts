import nodemailer from "nodemailer"
import dotenv from "dotenv"
import { resetPasswordEmailTemplate } from "../templates/resetPasswordEmail";

dotenv.config()

// SMTo -> Provider email pengirim 
// Set up SMTP logic 
export const transporter = nodemailer.createTransport({
    service:"gmail",
    auth:{
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});


export const sendResetPasswordEmail = async (email: string, name: string, resetLink: string) => {
  await transporter.sendMail({
    from: `"Event Hub Support" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Reset Your Password - Event Hub",
    html: resetPasswordEmailTemplate(name, resetLink),
  });
};

