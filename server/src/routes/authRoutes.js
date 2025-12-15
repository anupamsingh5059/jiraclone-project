const express = require("express");
const router = express.Router();
const passport = require("passport");
const { register, login, logout, oauthSuccess } = require("../controllers/authController");

const failureRedirect = `${process.env.FRONTEND_URL}/login?error=oauth_failed`;

// LOCAL
router.post("/auth/register", register);
router.post("/auth/login", login);
router.post("/auth/logout", logout);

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
