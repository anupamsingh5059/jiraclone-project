const express = require("express");
const router = express.Router();
const passport = require("passport");
const { register, login, oauthSuccess } = require("../controllers/authController");

// LOCAL
router.post("/auth/register", register);
router.post("/auth/login", login);

// GOOGLE OAUTH
router.get("/auth/google", passport.authenticate("google", { scope: ["email", "profile"] }));

router.get(
  "/auth/google/callback",
  passport.authenticate("google", { failureRedirect: "/login", session: false }),
  oauthSuccess
);

// GITHUB OAUTH
router.get("/auth/github", passport.authenticate("github", { scope: ["user:email"] }));

router.get(
  "/auth/github/callback",
  passport.authenticate("github", { failureRedirect: "/login", session: false }),
  oauthSuccess
);

// MICROSOFT OAUTH
router.get("/auth/microsoft", passport.authenticate("microsoft", { 
  scope: ["user.read", "email", "profile"] 
}));

router.get("/auth/microsoft/callback",
  passport.authenticate("microsoft", { failureRedirect: "/login", session: false }),
  oauthSuccess
);

module.exports = router;
