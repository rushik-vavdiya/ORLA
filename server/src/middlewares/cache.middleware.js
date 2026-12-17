import { gzipSync } from "node:zlib";

/**
 * In-memory cache for public catalogue GET responses.
 * Any non-private write clears the cache so visitors see fresh data.
 */

const MAX_AGE_MS = 5 * 60 * 1000; // 5 minutes
const MAX_ENTRIES = 300;

// Writes under these paths do not change the public catalogue
const PRIVATE_PATHS =
  /^\/api\/v1\/(auth|cart|wishlist|addresses|contacts|newsletter)(\/|$|\?)/;

const cacheEntries = new Map();
let cacheVersion = 0; // bumps on every clear

const clearCache = () => {
  cacheEntries.clear();
  cacheVersion += 1;
};

/**
 * Clears the catalogue cache after write requests (except private paths).
 */
export const clearCacheOnWrite = (req, res, next) => {
  const isReadMethod = ["GET", "HEAD", "OPTIONS"].includes(req.method);
  const isPrivatePath = PRIVATE_PATHS.test(req.originalUrl);

  if (!isReadMethod && !isPrivatePath) {
    clearCache();
    res.on("close", clearCache);
  }

  next();
};

/**
 * Serves a cached JSON body for matching GET URLs, or stores a new one.
 * Attach this on public list routes that should be cached.
 */
export const cacheResponse = (req, res, next) => {
  const cacheKey = req.originalUrl;
  const cachedEntry = cacheEntries.get(cacheKey);

  const setPublicCacheHeaders = () => {
    res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
  };

  // Step 1: return cached body if still fresh
  if (cachedEntry && Date.now() - cachedEntry.savedAt < MAX_AGE_MS) {
    res.vary("Accept-Encoding");
    res.type("application/json");
    setPublicCacheHeaders();

    if (!req.acceptsEncodings("gzip")) {
      return res.send(cachedEntry.json);
    }

    res.set("Content-Encoding", "gzip");
    return res.send(cachedEntry.gzip);
  }

  // Step 2: wrap res.json so a successful 200 response is stored
  const versionWhenStarted = cacheVersion;
  const originalSendJson = res.json.bind(res);

  res.json = (body) => {
    const responseIsOk = res.statusCode === 200;
    const cacheWasNotCleared = versionWhenStarted === cacheVersion;

    if (responseIsOk && cacheWasNotCleared) {
      const json = JSON.stringify(body);

      if (cacheEntries.size >= MAX_ENTRIES) {
        const oldestKey = cacheEntries.keys().next().value;
        cacheEntries.delete(oldestKey);
      }

      cacheEntries.set(cacheKey, {
        json,
        gzip: gzipSync(json),
        savedAt: Date.now(),
      });
      setPublicCacheHeaders();
    }

    return originalSendJson(body);
  };

  next();
};
