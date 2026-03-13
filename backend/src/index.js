import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import newsRoutes from "./routes/news.routes.js";
import navigationRoutes from "./routes/navigation.routes.js";
import footerRoutes from "./routes/footer.routes.js";
import pageRoutes from "./routes/page.routes.js";
import adsRoutes from "./routes/ads.routes.js";
import authRoutes from "./routes/auth.routes.js";
import siteSettingsRoutes from "./routes/site-settings.routes.js";
import categoryRoutes from "./routes/category.routes.js";
import commentRoutes from "./routes/comment.routes.js";
import userRoutes from "./routes/user.routes.js";
import analyticsRoutes from "./routes/analytics.routes.js";
import { connectToMongo } from "./db/mongo.js";
import { initNewsCollection } from "./models/news.model.js";
import { initNavigationCollection } from "./models/navigation.model.js";
import { initFooterCollection } from "./models/footer.model.js";
import { initSiteSettingsCollection } from "./models/site-settings.model.js";
import { initCategoryCollection } from "./models/category.model.js";
import { initCommentCollection } from "./models/comment.model.js";
import { initUserCollection } from "./models/user.model.js";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware.js";
import { requestIdMiddleware } from "./middleware/request-id.middleware.js";
import { requestLogger } from "./middleware/logger.middleware.js";

dotenv.config();

function normalizeOrigin(value) {
  return String(value || "").trim().replace(/\/+$/, "");
}

function parseAllowedOrigins() {
  const configuredOrigins = String(process.env.CORS_ORIGINS || "")
    .split(",")
    .map((origin) => normalizeOrigin(origin))
    .filter(Boolean);

  return [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "http://localhost:5175",
    "http://127.0.0.1:5175",
    "http://localhost:5176",
    "http://127.0.0.1:5176",
    normalizeOrigin(process.env.FRONTEND_URL),
    normalizeOrigin(process.env.ADMIN_URL),
    ...configuredOrigins,
  ].filter((origin, index, list) => Boolean(origin) && list.indexOf(origin) === index);
}

const app = express();
const port = Number(process.env.PORT) || 5000;
const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
const allowedOrigins = parseAllowedOrigins();

if (trustProxyHops > 0) {
  app.set("trust proxy", trustProxyHops);
}

app.set("etag", "strong");

if (process.env.ADMIN_PASSWORD && !process.env.ADMIN_PASSWORD_HASH) {
  console.warn(
    "[auth] ADMIN_PASSWORD is set without ADMIN_PASSWORD_HASH. Use hashed password for production.",
  );
}

app.use(
  cors({
    credentials: true,
    origin(origin, callback) {
      // Allow non-browser tools (no Origin header) and approved web apps.
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("Not allowed by CORS"));
    },
  }),
);
app.use(requestIdMiddleware);
app.use(express.json());
app.use(requestLogger);

app.get("/api/health", (_req, res) => {
  res.json({ success: true, message: "Backend is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/news", newsRoutes);
app.use("/api/navigation", navigationRoutes);
app.use("/api/footer", footerRoutes);
app.use("/api/pages", pageRoutes);
app.use("/api/ads", adsRoutes);
app.use("/api/site-settings", siteSettingsRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/users", userRoutes);
app.use("/api/analytics", analyticsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  try {
    const mongoUri = await connectToMongo();
    const publicUrl = normalizeOrigin(process.env.SERVER_PUBLIC_URL) || `http://localhost:${port}`;

    await initNewsCollection();
    await initNavigationCollection();
    await initFooterCollection();
    await initSiteSettingsCollection();
    await initCategoryCollection();
    await initCommentCollection();
    await initUserCollection();

    app.listen(port, () => {
      console.log(`Backend running on ${publicUrl}`);
      console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
      console.log(`Allowed origins: ${allowedOrigins.join(", ") || "none"}`);
      console.log(`Mongo connected: ${mongoUri}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
}

startServer();
