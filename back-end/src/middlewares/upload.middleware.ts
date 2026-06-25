import multer from "multer";
import { Request } from "express";
import cloudinary from "../lib/cloudinary";

// ✅ Simpan file di memory
const storage = multer.memoryStorage();

// ✅ Filter hanya image
function fileFilter(
  req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) {
  if (
    file.mimetype.startsWith("image/")
  ) {
    cb(null, true);
  } else {
    cb(
      new Error(
        "File harus berupa gambar"
      )
    );
  }
}

// ✅ Multer config
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

export const uploadBufferToCloudinary = (
  buffer: Buffer,
  folder: string = "events"
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "image" },
      (error, result) => {
        if (error || !result) return reject(error);
        resolve(result.secure_url); // ← ini yang disimpan ke DB
      }
    );
    stream.end(buffer);
  });
};