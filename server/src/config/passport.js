const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const GitHubStrategy = require("passport-github2").Strategy;
const MicrosoftStrategy = require("passport-microsoft").Strategy;
const { User, Role } = require("../models");
const dotenv = require("dotenv");
const https = require("https");
dotenv.config();

// Helper function to fetch GitHub user emails from API
async function fetchGitHubEmails(accessToken) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: "api.github.com",
      path: "/user/emails",
      method: "GET",
      headers: {
        "User-Agent": "Node.js",
        "Authorization": `Bearer ${accessToken}`,
        "Accept": "application/vnd.github.v3+json"
      }
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => {
        data += chunk;
      });
      res.on("end", () => {
        if (res.statusCode === 200) {
          try {
            const emails = JSON.parse(data);
            // Find primary email or first verified email
            const primaryEmail = emails.find((e) => e.primary && e.verified) || 
                                 emails.find((e) => e.verified) || 
                                 emails.find((e) => e.primary) ||
                                 emails[0];
            resolve(primaryEmail ? primaryEmail.email : null);
          } catch (error) {
            reject(error);
          }
        } else {
          reject(new Error(`GitHub API error: ${res.statusCode}`));
        }
      });
    });

    req.on("error", (error) => {
      reject(error);
    });

    req.end();
  });
}

// Helper function to handle OAuth user creation/retrieval
async function handleOAuthUser(profile, provider, done, accessToken = null) {
  try {
    // Only log in development
    if (process.env.NODE_ENV === "development") {
      console.log(`${provider} OAuth profile:`, JSON.stringify(profile, null, 2));
    }
    
    let email = profile.emails && profile.emails[0] ? profile.emails[0].value : null;
  
    // For GitHub, fetch email from API if not in profile
    if (!email && provider === "GitHub" && accessToken) {
      if (process.env.NODE_ENV === "development") {
        console.log("Fetching email from GitHub API...");
      }
      try {
        email = await fetchGitHubEmails(accessToken);
        if (process.env.NODE_ENV === "development") {
          console.log("GitHub email fetched:", email);
        }
      } catch (error) {
        console.error("Error fetching GitHub email:", error);
      }
    }
    
    if (!email) {
      console.error(`No email found in ${provider} profile`);
      return done(new Error(`No email found in ${provider} profile. Please ensure your email is public in your ${provider} account settings or grant email access permissions.`), null);
    }

    const existingUser = await User.findOne({
      where: { email },
      include: [{ model: Role }]
    });

    // If user exists, return existing user
    if (existingUser) {
      // Update fullname if it changed
      if (existingUser.fullname !== profile.displayName) {
        existingUser.fullname = profile.displayName || existingUser.fullname;
        await existingUser.save();
      }
      if (process.env.NODE_ENV === "development") {
        console.log(`Existing ${provider} user found:`, existingUser.email);
      }
      return done(null, existingUser);
    }

    const role = await Role.create({name: 'user'});
    // Create new user if they don't exist
    // Generate cryptographically secure random password for OAuth users
    const crypto = require('crypto');
    const securePassword = crypto.randomBytes(32).toString('hex');
    
    const user = await User.create({
      fullname: profile.displayName || profile.username || email.split('@')[0],
      email: email,
      password: securePassword,
      roleId: role.id,
    });

    if (process.env.NODE_ENV === "development") {
      console.log(`Created new ${provider} user:`, user.email);
    }
    done(null, user);
  } catch (error) {
    console.error(`Error in ${provider} OAuth handler:`, error);
    done(error, null);
  }
}

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
    },
    async (accessToken, refreshToken, profile, done) => {
      await handleOAuthUser(profile, "Google", done, accessToken);
    }
  )
);

passport.use(
  new GitHubStrategy(
    {
      clientID: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      callbackURL: process.env.GITHUB_CALLBACK_URL,
    },
    async (accessToken, refreshToken, profile, done) => {
      await handleOAuthUser(profile, "GitHub", done, accessToken);
    }
  )
);

passport.use(
  new MicrosoftStrategy(
    {
      clientID: process.env.MICROSOFT_CLIENT_ID,
      clientSecret: process.env.MICROSOFT_CLIENT_SECRET,
      callbackURL: process.env.MICROSOFT_CALLBACK_URL,
      tenant: process.env.MICROSOFT_TENANT || "common",
    },
    async (accessToken, refreshToken, profile, done) => {
      await handleOAuthUser(profile, "Microsoft", done, accessToken);
    }
  )
);

module.exports = passport;
