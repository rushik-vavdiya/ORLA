import { gzip } from "node:zlib";

const MIN_BYTES_TO_COMPRESS = 1024;

/**
 * Gzips larger JSON responses when the client accepts gzip.
 * Auth responses are skipped (they carry tokens).
 */
export const compressMiddleware = (req, res, next) => {
  const isAuthRoute = req.originalUrl.startsWith("/api/v1/auth");
  const clientAcceptsGzip = req.acceptsEncodings("gzip");

  if (isAuthRoute || !clientAcceptsGzip) {
    return next();
  }

  const originalSendJson = res.json.bind(res);

  res.json = (body) => {
    const json = JSON.stringify(body);

    if (json === undefined || Buffer.byteLength(json) < MIN_BYTES_TO_COMPRESS) {
      return originalSendJson(body);
    }

    gzip(json, (error, buffer) => {
      if (res.headersSent) return;

      if (error) {
        originalSendJson(body);
        return;
      }

      res.vary("Accept-Encoding");
      res.set("Content-Encoding", "gzip");
      res.type("application/json");
      res.send(buffer);
    });

    return res;
  };

  next();
};
