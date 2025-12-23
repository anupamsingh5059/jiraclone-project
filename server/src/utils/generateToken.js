const jwt = require("jsonwebtoken");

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
