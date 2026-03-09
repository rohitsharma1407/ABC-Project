import express from "express";
import cors from "cors";
import morgan from "morgan";
import dotenv from "dotenv";

import newsRoutes from "./routes/news.routes.js";
import navigationRoutes from "./routes/navigation.routes.js";
import footerRoutes from "./routes/footer.routes.js";
import pageRoutes from "./routes/page.routes.js";
import adsRoutes from "./routes/ads.routes.js";
import { connectToMongo } from "./db/mongo.js";
import { initNewsCollection } from "./models/news.model.js";
import { initNavigationCollection } from "./models/navigation.model.js";
import { initFooterCollection } from "./models/footer.model.js";
import { initSiteSettingsCollection } from "./models/site-settings.model.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5174",
  "http://localhost:5175",
  "http://127.0.0.1:5175",
  "http://localhost:5176",
  "http://127.0.0.1:5176",
  process.env.FRONTEND_URL,
  process.env.ADMIN_URL,
]
  .filter(Boolean)
  .filter((origin, index, list) => list.indexOf(origin) === index);

app.use(
  cors({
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
app.use(express.json());
app.use(morgan("dev"));

app.get("/api/health", (_req, res) => {
  res.json({ success: true, message: "Backend is running" });
});

app.use("/api/news", newsRoutes);
app.use("/api/navigation", navigationRoutes);
app.use("/api/footer", footerRoutes);
app.use("/api/pages", pageRoutes);
app.use("/api/ads", adsRoutes);

async function startServer() {
  try {
    const mongoUri = await connectToMongo();
    await initNewsCollection();
    await initNavigationCollection();
    await initFooterCollection();
    await initSiteSettingsCollection();

    app.listen(port, () => {
      console.log(`Backend running on http://localhost:${port}`);
      console.log(`Mongo connected: ${mongoUri}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
}

startServer();
