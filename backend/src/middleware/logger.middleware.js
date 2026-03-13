import morgan from "morgan";

morgan.token("reqId", (req) => req.id || "-");

export const requestLogger = morgan(
  ":reqId :remote-addr :method :url :status :res[content-length] - :response-time ms",
);
