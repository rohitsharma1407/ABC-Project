import { randomUUID } from "crypto";

export function requestIdMiddleware(req, res, next) {
  const incomingId = String(req.headers["x-request-id"] || "").trim();
  const requestId = incomingId || randomUUID();

  req.id = requestId;
  res.setHeader("X-Request-Id", requestId);
  next();
}
