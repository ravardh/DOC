import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import multer from "multer";
import connectDB from "./config/db.js";
import morgan from "morgan";
// Import routes
import authRoutes from "./routes/auth.js";
import hrRoutes from "./routes/hr.js";
import adminRoutes from "./routes/admin.js";
import publicRoutes from "./routes/public.js";
import teamRoutes from "./routes/team.js";

// Load environment variables
dotenv.config();

for (const key of ["MONGO_URI", "JWT_SECRET"]) {
  if (!process.env[key]) {
    console.error(`Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

const isDev = process.env.NODE_ENV === "development";

// Connect to MongoDB
connectDB();

const app = express();

// Behind a reverse proxy in production; needed for correct client IPs in rate limiting
app.set("trust proxy", 1);
app.disable("x-powered-by");

// Middleware
app.use(helmet());
app.use(
  cors({
    origin: [
      "https://dropsofchange.in",
      "https://www.dropsofchange.in",
      "http://dropsofchange.in",
      "http://www.dropsofchange.in",
      ...(isDev ? ["http://localhost:5173"] : []),
    ],
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ limit: "1mb", extended: true }));
app.use(morgan(isDev ? "dev" : "combined"));

const limiterOptions = { standardHeaders: "draft-8", legacyHeaders: false };
const loginLimiter = rateLimit({
  ...limiterOptions,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { message: "Too many login attempts. Please try again later." },
});
const formLimiter = rateLimit({
  ...limiterOptions,
  windowMs: 60 * 60 * 1000,
  limit: 20,
  message: { message: "Too many submissions. Please try again later." },
});

app.use("/auth/login", loginLimiter);
app.use(
  ["/hr/applicants/volunteer", "/hr/applicants/intern", "/public/contact", "/public/donations"],
  (req, res, next) => (req.method === "POST" ? formLimiter(req, res, next) : next())
);

// Routes
app.use("/auth", authRoutes);
app.use("/hr", hrRoutes);
app.use("/admin", adminRoutes);
app.use("/public", publicRoutes);
app.use("/team", teamRoutes);

app.get("/", (req, res) => {
  res.status(200).json({ message: "Server Connected" });
});

// Error handling middleware
// Express identifies error handlers by the 4-arg signature
app.use((err, req, res, next) => {
  console.error(err.stack);

  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      message: "File size is too large. Maximum size is 10MB.",
    });
  }

  if (err instanceof multer.MulterError) {
    return res.status(400).json({ message: err.message });
  }

  if (
    err.message === "Invalid file type. Only JPEG, PNG, and WebP are allowed."
  ) {
    return res.status(400).json({
      message: err.message,
    });
  }

  // Malformed JSON body / payload too large from body parsers
  if (err.type === "entity.parse.failed" || err.type === "entity.too.large") {
    return res.status(err.status || 400).json({ message: "Invalid request body." });
  }

  res.status(500).json({
    message: "Something went wrong!",
    error: isDev ? err.message : undefined,
  });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
