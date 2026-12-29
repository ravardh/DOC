import mongoose from "mongoose";

// Blocks javascript:/data: URLs that would execute when rendered as links
const httpUrl = {
  validator: (v) => !v || /^https?:\/\//i.test(v),
  message: "URL must start with http:// or https://",
};

const publicationSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      required: true,
      enum: ["newsletter", "annual_report"],
    },
    description: {
      type: String,
      required: true,
    },
    fileUrl: {
      type: String,
      required: true,
      validate: httpUrl,
    },
    flipbookUrl: {
      type: String,
      default: "",
      validate: httpUrl,
    },
    coverImage: {
      type: String,
      required: true,
    },
    publishDate: {
      type: Date,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const Publication = mongoose.model("Publication", publicationSchema);

export default Publication;
