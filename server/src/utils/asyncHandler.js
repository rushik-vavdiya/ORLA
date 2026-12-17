/**
 * Wraps an async Express route handler.
 * If the handler throws or rejects, Express receives the error via next().
 * Without this, unhandled promise rejections can crash or hang the request.
 *
 * @param {Function} routeHandler - async (req, res, next) => { ... }
 * @returns {Function} Express middleware
 */
export const asyncHandler = (routeHandler) => {
  return (req, res, next) => {
    Promise.resolve(routeHandler(req, res, next)).catch(next);
  };
};
