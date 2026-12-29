import User from "../models/User.js";
import CoreTeam from "../models/CoreTeam.js";
import Gallery from "../models/gallery.js";
import { uploadImage, destroyImage } from "../config/cloudinary.js";
import Publication from "../models/Publication.js";

const ROLES = ["admin", "hr", "team"];

// User Management
export const createUser = async (req, res) => {
  try {
    const { email, password, role } = req.body ?? {};
    if (!email || !password || !role) {
      return res.status(400).json({ message: "Email, password and role are required" });
    }
    if (!ROLES.includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters" });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: "User already exists" });
    }

    const user = await User.create({ email: normalizedEmail, password: String(password), role });
    res.status(201).json({
      _id: user._id,
      email: user.email,
      role: user.role,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const { email, password, role } = req.body ?? {};
    if (email) user.email = String(email).trim().toLowerCase();
    if (role) {
      if (!ROLES.includes(role)) return res.status(400).json({ message: "Invalid role" });
      user.role = role;
    }
    if (password) {
      if (String(password).length < 8) {
        return res.status(400).json({ message: "Password must be at least 8 characters" });
      }
      // Set on the document so the pre-save hook hashes it
      user.password = String(password);
    }
    await user.save();

    res.json({ _id: user._id, email: user.email, role: user.role, createdAt: user.createdAt });
  } catch (error) {
    if (error.code === 11000) return res.status(400).json({ message: "Email already in use" });
    res.status(500).json({ message: error.message });
  }
};

export const deleteUser = async (req, res) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ message: "You cannot delete your own account" });
    }
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: "User deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Core Team Management
export const addCoreTeamMember = async (req, res) => {
  try {
    const profilePhotoPath = req.file ? await uploadImage(req.file, "core-team") : "";

    const { name, position, linkedin, instagram, order } = req.body;

    const coreTeamData = {
      profilePhotoPath,
      name,
      position,
      linkedin,
      instagram,
      order: parseInt(order) || 1,
    };

    const coreTeam = await CoreTeam.create(coreTeamData);

    res.status(201).json(coreTeam);
  } catch (error) {
    if (error.name === "ValidationError") return res.status(400).json({ message: error.message });
    console.error("Error adding core team member:", error.message);
    res.status(500).json({ message: error.message });
  }
};

export const getCoreTeamMembers = async (req, res) => {
  try {
    const coreTeam = await CoreTeam.find({ active: true }).sort("order");
    res.json(coreTeam);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateCoreTeamMember = async (req, res) => {
  try {
    const existingMember = await CoreTeam.findById(req.params.id);
    if (!existingMember) {
      return res.status(404).json({ message: "Core team member not found" });
    }

    const { name, position, linkedin, instagram, order, active } = req.body ?? {};
    const updateData = { name, position, linkedin, instagram, active };
    if (order !== undefined) updateData.order = parseInt(order) || existingMember.order;
    Object.keys(updateData).forEach((k) => updateData[k] === undefined && delete updateData[k]);

    if (req.file) {
      updateData.profilePhotoPath = await uploadImage(req.file, "core-team");
      await destroyImage(existingMember.profilePhotoPath);
    }

    const coreTeam = await CoreTeam.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true, runValidators: true }
    );
    res.json(coreTeam);
  } catch (error) {
    if (error.name === "ValidationError") return res.status(400).json({ message: error.message });
    res.status(500).json({ message: error.message });
  }
};

export const deleteCoreTeamMember = async (req, res) => {
  try {
    await CoreTeam.findByIdAndUpdate(req.params.id, { active: false });
    res.json({ message: "Core team member deactivated" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Gallery Management
export const addGalleryPicture = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Image file is required" });
    }
    const imageUrl = await uploadImage(req.file, "gallery");

    const newGalleryImage = await Gallery.create({
      title: req.body.title,
      description: req.body.description,
      category: req.body.category,
      imageUrl: imageUrl,
    });

    res.status(201).json(newGalleryImage);
  } catch (error) {
    console.error("Error in addGalleryPicture:", error);
    res.status(500).json({ message: error.message });
  }
};

export const deleteGalleryPicture = async (req, res) => {
  try {
    const image = await Gallery.findById(req.params.id);
    if (!image) {
      return res.status(404).json({ message: "Image not found" });
    }
    await destroyImage(image.imageUrl);

    await Gallery.findByIdAndDelete(req.params.id);
    res.json({ message: "Image deleted successfully" });
  } catch (error) {
    console.error("Error in deleteGalleryPicture:", error);
    res.status(500).json({ message: error.message });
  }
};

export const getGalleryPicture = async (req, res) => {
  try {
    const images = await Gallery.find().sort("-createdAt");
    res.json(images);
  } catch (error) {
    console.error("Error in getGalleryPicture:", error);
    res.status(500).json({ message: error.message });
  }
};

// Publication Controllers
export const createPublication = async (req, res) => {
  try {
    const { title, type, description, publishDate, fileUrl, flipbookUrl } =
      req.body;

    // Check for cover image in req.file (multer)
    if (!req.file) {
      return res.status(400).json({ message: "Cover image is required" });
    }

    if (!fileUrl) {
      return res.status(400).json({ message: "File URL is required" });
    }

    const coverImage = await uploadImage(req.file, "publications/covers");

    // Create new publication
    const publication = await Publication.create({
      title,
      type,
      description,
      publishDate,
      fileUrl,
      flipbookUrl:flipbookUrl || "",
      coverImage,
      isActive: true,
    });

    res.status(201).json(publication);
  } catch (error) {
    if (error.name === "ValidationError") return res.status(400).json({ message: error.message });
    console.error("Error creating publication:", error);
    res
      .status(500)
      .json({ message: "Error creating publication: " + error.message });
  }
};

export const getPublications = async (req, res) => {
  try {
    const publications = await Publication.find().sort({ publishDate: -1 });
    res.json(publications);
  } catch (error) {
    console.error("Error fetching publications:", error);
    res.status(500).json({ message: "Error fetching publications" });
  }
};

export const deletePublication = async (req, res) => {
  try {
    const publication = await Publication.findById(req.params.id);
    if (!publication) {
      return res.status(404).json({ message: "Publication not found" });
    }

    await destroyImage(publication.coverImage);

    // Use findByIdAndDelete instead of remove()
    await Publication.findByIdAndDelete(req.params.id);
    res.json({ message: "Publication deleted successfully" });
  } catch (error) {
    console.error("Error deleting publication:", error);
    res.status(500).json({ message: "Error deleting publication" });
  }
};
