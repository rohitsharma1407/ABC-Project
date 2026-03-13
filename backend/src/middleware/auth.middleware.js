import jwt from "jsonwebtoken";
import { AppError } from "../utils/app-error.js";

function getTokenFromHeader(req) {
  const authHeader = String(req.headers.authorization || "");
  if (!authHeader.startsWith("Bearer ")) {
    return "";
  }

  return authHeader.slice("Bearer ".length).trim();
}

export function requireAuth(req, _res, next) {
  const token = getTokenFromHeader(req);
  if (!token) {
    return next(new AppError(401, "Authorization token missing"));
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return next(new AppError(500, "JWT_SECRET is not configured"));
  }

  try {
    const payload = jwt.verify(token, jwtSecret);
    if (!payload || payload.type !== "access") {
      return next(new AppError(401, "Invalid access token"));
    }
    req.user = payload;
    return next();
  } catch (_error) {
    return next(new AppError(401, "Invalid or expired token"));
  }
}
