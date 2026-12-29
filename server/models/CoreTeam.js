import mongoose from "mongoose";

// Blocks javascript:/data: URLs that would execute when rendered as links
const httpUrl = {
  validator: (v) => !v || /^https?:\/\//i.test(v),
  message: "URL must start with http:// or https://",
};

const coreTeamSchema = new mongoose.Schema(
  {
    profilePhotoPath: {
      type: String,
    },
    name: {
      type: String,
      required: true,
    },
    position: {
      type: String,
      required: true,
    },
    linkedin: {
      type: String,
      validate: httpUrl,
    },
    instagram: {
      type: String,
      validate: httpUrl,
    },
    active: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      required: true,
    },
  },
  { timestamps: true }
);

const CoreTeam = mongoose.model("CoreTeam", coreTeamSchema);
export default CoreTeam;
