const express = require("express");
const router = express.Router();
const passport = require("passport");
const { authenticateJWT, requireJWT } = require("../middleware/auth");
const { authLimiter } = require("../middleware/rateLimiter");
const { registerValidator, loginValidator, validate } = require("../middleware/validators");
const { register, login, logout, oauthSuccess, changePassword } = require("../controllers/authController");

const failureRedirect = `${process.env.FRONTEND_URL || "http://localhost:3001"}/login?error=oauth_failed`;

// LOCAL - Apply rate limiting to auth endpoints
router.post("/auth/register", authLimiter, registerValidator, validate, register);
router.post("/auth/login", authLimiter, loginValidator, validate, login);
router.post("/auth/logout", logout);

// Change password (requires authentication)
router.use(authenticateJWT);
router.use(requireJWT);
router.post("/auth/change-password", changePassword);

// GOOGLE OAUTH
router.get("/auth/google", passport.authenticate("google", { scope: ["email", "profile"] }));

router.get(
  "/auth/google/callback",
  passport.authenticate("google", { 
    failureRedirect: failureRedirect, 
    session: false 
  }),
  oauthSuccess
);

// GITHUB OAUTH
router.get("/auth/github", passport.authenticate("github", { scope: ["user:email"] }));

router.get(
  "/auth/github/callback",
  passport.authenticate("github", { 
    failureRedirect: failureRedirect, 
    session: false 
  }),
  oauthSuccess
);

// MICROSOFT OAUTH
router.get("/auth/microsoft", passport.authenticate("microsoft", { 
  scope: ["user.read", "email", "profile"] 
}));

router.get("/auth/microsoft/callback",
  passport.authenticate("microsoft", { 
    failureRedirect: failureRedirect, 
    session: false 
  }),
  oauthSuccess
);

module.exports = router;
