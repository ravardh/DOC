import Contact from "../models/Contact.js";
import Donation from "../models/Donation.js";
import { uploadImage } from "../config/cloudinary.js";
import AnnouncementModel from "../models/announcement.js";
import mongoose from "mongoose";
import Publication from "../models/Publication.js";
import { sendNotificationEmail } from "../utils/emailService.js";

// Contact Form
export const submitContact = async (req, res) => {
  try {
    const { name, email, message } = req.body ?? {};
    if (!name || !email || !message) {
      return res.status(400).json({ message: "Name, email and message are required." });
    }
    const contact = await Contact.create({ name: String(name), email: String(email), message: String(message) });

    sendNotificationEmail('contact', { name, email, message });

    res.status(201).json({ message: "Message sent successfully.", id: contact._id });
  } catch (error) {
    if (error.name === "ValidationError") return res.status(400).json({ message: error.message });
    console.error("Contact submission error:", error);
    res.status(500).json({ message: "Failed to send message. Please try again later." });
  }
};

// Contact Form
export const getContact = async (req, res) => {
  try {
    const contacts = await Contact.find().sort({ createdAt: -1 });
    res.json(contacts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Donations
export const submitDonation = async (req, res) => {
  try {
    const { name, email, amount, mode, utr } = req.body ?? {};
    if (!name || !email || !amount || !mode || !utr) {
      return res.status(400).json({ message: "Name, email, amount, payment mode and UTR are required." });
    }
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: "Please enter a valid donation amount." });
    }

    const screenshotPath = req.file ? await uploadImage(req.file, "donations") : "";

    // Whitelist fields so the public can't set receiptGenerated etc.
    const donation = await Donation.create({
      name: String(name),
      email: String(email),
      amount: numericAmount,
      mode: String(mode),
      utr: String(utr),
      screenshotPath,
      date: new Date(),
    });

    sendNotificationEmail('donation', {
      donorName: donation.name,
      email: donation.email,
      amount: donation.amount,
      paymentMethod: donation.mode,
      transactionId: donation.utr,
      screenshotPath,
    });

    res.status(201).json({ message: "Donation details submitted successfully.", id: donation._id });
  } catch (error) {
    if (error.name === "ValidationError") return res.status(400).json({ message: error.message });
    console.error("Donation submission error:", error);
    res.status(500).json({ message: "Failed to submit donation details. Please try again later." });
  }
};

export const getDonations = async (req, res) => {
  try {
    const donations = await Donation.find().sort({ date: -1 });
    res.json(donations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateDonationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { receiptGenerated } = req.body;

    const donation = await Donation.findByIdAndUpdate(
      id,
      { receiptGenerated: receiptGenerated === true || receiptGenerated === "true" },
      { new: true }
    );

    if (!donation) {
      return res.status(404).json({ message: "Donation not found" });
    }

    res.json(donation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create a new announcement
export const newAnnouncement = async (req, res) => {
  try {
    const { Title, Announcement, order } = req.body;

    // Validate and prepare data
    const announcementData = {
      Title: typeof Title === "string" ? Title.trim() : "",
      Announcement: typeof Announcement === "string" ? Announcement.trim() : "",
      order: parseInt(order) || 1,
    };

    // Basic validation
    if (!announcementData.Title) {
      return res.status(400).json({ message: "Title is required." });
    }
    if (!announcementData.Announcement) {
      return res
        .status(400)
        .json({ message: "Announcement content is required." });
    }

    // Create new announcement
    const newAnnouncement = new AnnouncementModel(announcementData);
    const savedAnnouncement = await newAnnouncement.save();

    res.status(201).json(savedAnnouncement);
  } catch (error) {
    console.error("Create announcement error:", error);
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation error",
        errors: Object.values(error.errors).map((err) => err.message),
      });
    }
    res.status(500).json({
      message: "Failed to create announcement",
      error: error.message,
    });
  }
};

// Get all announcements
export const allAnnouncement = async (req, res) => {
  try {
    const announcements = await AnnouncementModel.find().sort({ order: 1 });
    res.status(200).json(announcements);
  } catch (error) {
    console.error("Get announcements error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Update an announcement by ID
export const updateAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    let { Title, Announcement, order } = req.body;

    // Validate ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid announcement ID." });
    }

    // Find the announcement first to confirm it exists
    const existingAnnouncement = await AnnouncementModel.findById(id);
    if (!existingAnnouncement) {
      return res.status(404).json({ message: "Announcement not found." });
    }

    // Validate and prepare update data
    const updateData = {
      Title: typeof Title === "string" ? Title.trim() : "",
      Announcement: typeof Announcement === "string" ? Announcement.trim() : "",
      order: parseInt(order) || existingAnnouncement.order,
    };

    // Basic validation
    if (!updateData.Title) {
      return res.status(400).json({ message: "Title is required." });
    }
    if (!updateData.Announcement) {
      return res
        .status(400)
        .json({ message: "Announcement content is required." });
    }
    if (updateData.order < 1) {
      updateData.order = 1;
    }

    // Update the announcement
    const updatedAnnouncement = await AnnouncementModel.findByIdAndUpdate(
      id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedAnnouncement) {
      return res
        .status(500)
        .json({ message: "Failed to update announcement." });
    }

    console.log("Successfully updated announcement:", updatedAnnouncement._id);
    res.status(200).json(updatedAnnouncement);
  } catch (error) {
    console.error("Update announcement error:", {
      error: error.message,
      stack: error.stack,
      name: error.name,
      code: error.code,
    });

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation error",
        errors: Object.values(error.errors).map((err) => err.message),
      });
    }
    if (error.name === "CastError") {
      return res
        .status(400)
        .json({ message: "Invalid announcement ID format." });
    }
    res.status(500).json({
      message: "Failed to update announcement",
      error: error.message,
    });
  }
};

// Delete an announcement by ID
export const removeAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedAnnouncement = await AnnouncementModel.findByIdAndDelete(id);

    if (!deletedAnnouncement) {
      return res.status(404).json({ message: "Announcement not found." });
    }

    res.status(200).json({ message: "Announcement deleted successfully." });
  } catch (error) {
    console.error("Delete announcement error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Publication Controllers
export const getPublicPublications = async (req, res) => {
  try {
    const publications = await Publication.find({ isActive: true }).sort({
      publishDate: -1,
    });
    res.json(publications);
  } catch (error) {
    console.error("Error fetching publications:", error);
    res.status(500).json({ message: "Error fetching publications" });
  }
};

export const getPublicationById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Publication not found" });
    }
    const publication = await Publication.findOne({
      _id: req.params.id,
      isActive: true,
    });

    if (!publication) {
      return res.status(404).json({ message: "Publication not found" });
    }

    res.json(publication);
  } catch (error) {
    console.error("Error fetching publication:", error);
    res.status(500).json({ message: "Error fetching publication" });
  }
};
