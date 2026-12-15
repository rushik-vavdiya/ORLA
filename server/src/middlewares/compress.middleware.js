import { gzipSync } from "node:zlib";

const MIN_BYTES = 1024;

/** Gzips larger JSON responses. Auth responses carry tokens, so they are left as they are. */
export const compressMiddleware = (req, res, next) => {
  if (req.originalUrl.startsWith("/api/v1/auth") || !req.acceptsEncodings("gzip")) {
    return next();
  }

  const sendJson = res.json.bind(res);

  res.json = (body) => {
    const json = JSON.stringify(body);
    if (json === undefined || Buffer.byteLength(json) < MIN_BYTES) return sendJson(body);

    res.vary("Accept-Encoding");
    res.set("Content-Encoding", "gzip");
    res.type("application/json");
    return res.send(gzipSync(json));
  };

  next();
};
