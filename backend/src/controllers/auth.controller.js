import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { AppError } from "../utils/app-error.js";
import {
  createAdminSession,
  findAdminSessionByJti,
  revokeAdminSession,
} from "../models/admin-session.model.js";

function buildTokenPayload() {
  return {
    role: "admin",
    email: process.env.ADMIN_EMAIL,
  };
}

function getAuthConfig() {
  const accessTokenSecret = String(process.env.JWT_SECRET || "");
  const refreshTokenSecret = String(process.env.REFRESH_TOKEN_SECRET || accessTokenSecret);
  const accessTokenExpiresIn = String(process.env.ACCESS_TOKEN_EXPIRES_IN || "15m");
  const refreshTokenExpiresIn = String(process.env.REFRESH_TOKEN_EXPIRES_IN || "7d");

  return {
    accessTokenSecret,
    refreshTokenSecret,
    accessTokenExpiresIn,
    refreshTokenExpiresIn,
  };
}

function parseJwtExpiryToDate(token) {
  const decoded = jwt.decode(token);
  if (!decoded || typeof decoded !== "object" || !decoded.exp) {
    return null;
  }

  return new Date(decoded.exp * 1000);
}

async function issueTokenPair({ email }) {
  const {
    accessTokenSecret,
    refreshTokenSecret,
    accessTokenExpiresIn,
    refreshTokenExpiresIn,
  } = getAuthConfig();

  if (!accessTokenSecret || !refreshTokenSecret) {
    throw new AppError(500, "Auth token secrets are not configured");
  }

  const payload = buildTokenPayload();
  const refreshJti = randomUUID();

  const accessToken = jwt.sign(
    { ...payload, type: "access" },
    accessTokenSecret,
    { expiresIn: accessTokenExpiresIn },
  );

  const refreshToken = jwt.sign(
    { ...payload, type: "refresh" },
    refreshTokenSecret,
    { expiresIn: refreshTokenExpiresIn, jwtid: refreshJti },
  );

  const refreshExpiryDate = parseJwtExpiryToDate(refreshToken);
  if (!refreshExpiryDate) {
    throw new AppError(500, "Unable to determine refresh token expiry");
  }

  await createAdminSession({
    jti: refreshJti,
    userEmail: email,
    expiresAt: refreshExpiryDate,
  });

  return { accessToken, refreshToken };
}

async function verifyRefreshToken(refreshToken) {
  const { refreshTokenSecret } = getAuthConfig();

  if (!refreshTokenSecret) {
    throw new AppError(500, "REFRESH_TOKEN_SECRET is not configured");
  }

  let payload;
  try {
    payload = jwt.verify(refreshToken, refreshTokenSecret);
  } catch (_error) {
    throw new AppError(401, "Invalid or expired refresh token");
  }

  if (!payload || payload.type !== "refresh" || !payload.jti) {
    throw new AppError(401, "Invalid refresh token payload");
  }

  const session = await findAdminSessionByJti(payload.jti);
  if (!session || session.revokedAt) {
    throw new AppError(401, "Refresh session is not active");
  }

  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    throw new AppError(401, "Refresh session has expired");
  }

  return payload;
}

export function adminLogin(req, res, next) {
  const { email, password } = req.body;

  const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const adminPasswordHash = String(process.env.ADMIN_PASSWORD_HASH || "").trim();
  const adminPassword = String(process.env.ADMIN_PASSWORD || "");

  if (!adminEmail || (!adminPasswordHash && !adminPassword)) {
    return next(new AppError(500, "Auth environment variables are not configured"));
  }

  const inputEmail = String(email || "").trim().toLowerCase();
  const inputPassword = String(password || "");

  if (inputEmail !== adminEmail) {
    return next(new AppError(401, "Invalid email or password"));
  }

  const verifyPassword = adminPasswordHash
    ? bcrypt.compare(inputPassword, adminPasswordHash)
    : Promise.resolve(inputPassword === adminPassword);

  verifyPassword
    .then((isValidPassword) => {
      if (!isValidPassword) {
        throw new AppError(401, "Invalid email or password");
      }

      return issueTokenPair({ email: adminEmail });
    })
    .then(({ accessToken, refreshToken }) => {
      return res.json({
        success: true,
        message: "Login successful",
        data: {
          token: accessToken,
          refreshToken,
          user: {
            email: adminEmail,
            role: "admin",
          },
        },
      });
    })
    .catch((error) => next(error));
}

export function getMe(req, res) {
  return res.json({
    success: true,
    data: {
      user: {
        email: req.user?.email || "",
        role: req.user?.role || "admin",
      },
    },
  });
}

export function refreshAccessToken(req, res, next) {
  const { refreshToken } = req.body;

  verifyRefreshToken(refreshToken)
    .then(async (payload) => {
      await revokeAdminSession(payload.jti);

      const { accessToken, refreshToken: nextRefreshToken } = await issueTokenPair({
        email: payload.email,
      });

      return res.json({
        success: true,
        message: "Token refreshed",
        data: {
          token: accessToken,
          refreshToken: nextRefreshToken,
        },
      });
    })
    .catch((error) => next(error));
}

export function adminLogout(req, res, next) {
  const { refreshToken } = req.body;

  verifyRefreshToken(refreshToken)
    .then(async (payload) => {
      await revokeAdminSession(payload.jti);
      return res.json({ success: true, message: "Logged out successfully" });
    })
    .catch((error) => next(error));
}
