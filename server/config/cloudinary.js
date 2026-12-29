import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';
import fs from 'fs/promises';

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

// Uploads a multer temp file and always removes it from local disk afterwards
export const uploadImage = async (file, folder) => {
  try {
    const result = await cloudinary.uploader.upload(file.path, {
      folder,
      resource_type: 'image',
    });
    return result.secure_url;
  } finally {
    await fs.unlink(file.path).catch(() => {});
  }
};

// e.g. https://res.cloudinary.com/x/image/upload/v123/gallery/abc.jpg -> gallery/abc
export const publicIdFromUrl = (url) => {
  const parts = String(url).split('/upload/')[1]?.split('/') ?? [];
  const versionIdx = parts.findIndex((p) => /^v\d+$/.test(p));
  const idParts = versionIdx >= 0 ? parts.slice(versionIdx + 1) : parts;
  return idParts.join('/').replace(/\.[^/.]+$/, '') || null;
};

export const destroyImage = async (url) => {
  const publicId = url && publicIdFromUrl(url);
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error('Error deleting image from Cloudinary:', error);
  }
};

export default cloudinary;
