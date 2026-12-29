import express from "express";
import {
  submitContact,
  submitDonation,
  getDonations,
  getContact,
  updateDonationStatus,
  removeAnnouncement,
  allAnnouncement,
  newAnnouncement,
  updateAnnouncement,
  getPublicPublications,
  getPublicationById
} from "../controllers/publicController.js";
import upload from "../middleware/upload.js";
import { protect, admin, hr } from "../middleware/auth.js";
import { getGalleryPicture } from '../controllers/adminController.js';
import Visitor from "../models/Visitor.js";

const router = express.Router();

// Contact routes
router.post("/contact", submitContact);
router.get("/contact", protect, hr, getContact);

// Donation routes
router.post("/donations", upload.single("screenshot"), submitDonation);
router.get("/donations", protect, admin, getDonations);
router.put('/donations/:id/status', protect, admin, updateDonationStatus);

//Breaking News
router.post("/Announcement", protect, hr, newAnnouncement);
router.get("/Announcement", allAnnouncement);
router.delete("/Announcement/:id", protect, hr, removeAnnouncement);
router.put("/Announcement/:id", protect, hr, updateAnnouncement);

// Gallery Routes
router.get('/gallery', getGalleryPicture);

// Get current visitor count
router.get("/visitor-count", async (req, res) => {
  try {
    let visitor = await Visitor.findOne();
    if (!visitor) {
      visitor = await Visitor.create({ count: 0 });
    }
    res.json({ count: visitor.count });
  } catch (error) {
    console.error("Error getting visitor count:", error);
    res.status(500).json({ message: "Error getting visitor count" });
  }
});

// Increment visitor count
router.post("/increment-visitor", async (req, res) => {
  try {
    const visitor = await Visitor.findOneAndUpdate(
      {},
      { $inc: { count: 1 }, $set: { lastUpdated: new Date() } },
      { new: true, upsert: true }
    );

    res.json({ count: visitor.count });
  } catch (error) {
    console.error("Error incrementing visitor count:", error);
    res.status(500).json({ message: "Error incrementing visitor count" });
  }
});

// Publication Routes
router.get("/publications", getPublicPublications);
router.get("/publications/:id", getPublicationById);

export default router;
