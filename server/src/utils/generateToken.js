const jwt = require("jsonwebtoken");

/**
 * Generates a JWT token with the provided payload
 * @param {Object} payload - The payload to encode in the token
 * @param {Object} options - Optional configuration (expiresIn, etc.)
 * @returns {string} The signed JWT token
 */
module.exports = function generateToken(payload, options = {}) {
  const defaultOptions = {
    expiresIn: options.expiresIn || "7d",
  };

  return jwt.sign(
    payload,
    process.env.JWT_SECRET,
    defaultOptions
  );
};
