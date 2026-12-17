import { gzipSync } from "node:zlib";

// Keeps the answers of the public catalogue pages in memory, so most visitors
// do not wait for the database. Any change to the data empties it.
const MAX_AGE_MS = 5 * 60 * 1000; // covers changes made outside the API
const MAX_ENTRIES = 300;

// Writes to these do not change what the catalogue shows
const PRIVATE_PATHS = /^\/api\/v1\/(auth|cart|wishlist|addresses|contacts|newsletter)(\/|$|\?)/;

const entries = new Map();
let version = 0; // goes up on every clear

const clearCache = () => {
  entries.clear();
  version += 1;
};

export const clearCacheOnWrite = (req, res, next) => {
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !PRIVATE_PATHS.test(req.originalUrl)) {
    clearCache();
    res.on("close", clearCache);
  }

  next();
};

export const cacheResponse = (req, res, next) => {
  const key = req.originalUrl;
  const entry = entries.get(key);

  // Browsers/CDNs may reuse the body briefly; the in-memory cache is the source of truth
  const setPublicCacheHeaders = () => {
    res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
  };

  if (entry && Date.now() - entry.savedAt < MAX_AGE_MS) {
    res.vary("Accept-Encoding");
    res.type("application/json");
    setPublicCacheHeaders();

    if (!req.acceptsEncodings("gzip")) return res.send(entry.json);

    res.set("Content-Encoding", "gzip");
    return res.send(entry.gzip);
  }

  const startVersion = version;
  const sendJson = res.json.bind(res);

  res.json = (body) => {
    // Do not keep errors, or data read while something was being changed
    if (res.statusCode === 200 && startVersion === version) {
      const json = JSON.stringify(body);

      if (entries.size >= MAX_ENTRIES) entries.delete(entries.keys().next().value);
      entries.set(key, { json, gzip: gzipSync(json), savedAt: Date.now() });
      setPublicCacheHeaders();
    }

    return sendJson(body);
  };

  next();
};
