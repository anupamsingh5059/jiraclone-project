const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const GitHubStrategy = require("passport-github2").Strategy;
const MicrosoftStrategy = require("passport-microsoft").Strategy;
const { User, Role } = require("../models");
const dotenv = require("dotenv");
dotenv.config();

// Helper function to handle OAuth user creation/retrieval
async function handleOAuthUser(profile, provider, done) {
  try {
    const email = profile.emails && profile.emails[0] ? profile.emails[0].value : null;
    if (!email) {
      return done(new Error(`No email found in ${provider} profile`), null);
    }

    const existingUser = await User.findOne({
      where: { email },
      include: [{ model: Role }]
    });

    // Get default role
    let defaultRole = await Role.findOne({ where: { name: 'user' } });
    if (!defaultRole) {
      defaultRole = await Role.create({ name: 'user' });
    }

    // If user exists and has a role, return existing user
    if (existingUser && existingUser.Role) {
      return done(null, existingUser);
    }

    // If user exists but has no role, update them
    if (existingUser) {
      existingUser.roleId = defaultRole.id;
      existingUser.fullname = profile.displayName || profile.username || email.split('@')[0];
      await existingUser.save();
      return done(null, existingUser);
    }

    // Create new user if they don't exist
    const user = await User.create({
      fullname: profile.displayName || profile.username || email.split('@')[0],
      email: email,
      password: Math.random().toString(36).slice(-12), // Generate random password for OAuth users
      roleId: defaultRole.id,
    });

    done(null, user);
  } catch (error) {
    done(error, null);
  }
}

// Google OAuth Strategy
const getGoogleCallbackURL = () => {
  if (process.env.GOOGLE_CALLBACK_URL) {
    return process.env.GOOGLE_CALLBACK_URL;
  }
  // Construct full URL if not provided
  const serverUrl = process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5000}`;
  return `${serverUrl}/api/auth/google/callback`;
};

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_SECRET,
      callbackURL: getGoogleCallbackURL(),
    },
    async (accessToken, refreshToken, profile, done) => {
      await handleOAuthUser(profile, "Google", done);
    }
  )
);

// GitHub OAuth Strategy
const getGitHubCallbackURL = () => {
  if (process.env.GITHUB_CALLBACK_URL) {
    return process.env.GITHUB_CALLBACK_URL;
  }
  const serverUrl = process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5000}`;
  return `${serverUrl}/api/auth/github/callback`;
};

passport.use(
  new GitHubStrategy(
    {
      clientID: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      callbackURL: getGitHubCallbackURL(),
    },
    async (accessToken, refreshToken, profile, done) => {
      await handleOAuthUser(profile, "GitHub", done);
    }
  )
);

// Microsoft OAuth Strategy
const getMicrosoftCallbackURL = () => {
  if (process.env.MICROSOFT_CALLBACK_URL) {
    return process.env.MICROSOFT_CALLBACK_URL;
  }
  const serverUrl = process.env.SERVER_URL || `http://localhost:${process.env.PORT || 3000}`;
  return `${serverUrl}/api/auth/microsoft/callback`;
};

passport.use(
  new MicrosoftStrategy(
    {
      clientID: process.env.MICROSOFT_CLIENT_ID,
      clientSecret: process.env.MICROSOFT_CLIENT_SECRET,
      callbackURL: getMicrosoftCallbackURL(),
      tenant: process.env.MICROSOFT_TENANT || "common",
    },
    async (accessToken, refreshToken, profile, done) => {
      await handleOAuthUser(profile, "Microsoft", done);
    }
  )
);

module.exports = passport;
