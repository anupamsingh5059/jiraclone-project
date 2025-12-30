const bcrypt = require("bcryptjs");
const { User, Role } = require("../models");
const generateToken = require("../utils/generateToken");
const { createSession, deleteSession } = require("../services/session");
const { queueEmail } = require("../services/notifications/emailService");

const frontendUrl = process.env.FRONTEND_URL;
const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || 'sessionId';

// REGISTER
exports.register = async (req, res) => {
  try {
    const { email, fullname, password, roleName } = req.body;

    const userExists = await User.findOne({ where: { email } });
    if (userExists) {
      return res.status(400).json({ 
        success: false,
        message: "User already exists" 
      });
    }
    
    // If password is not provided, generate a secure random password
    // This is useful for admin-created users who will receive the password via email
    let finalPassword = password;
    let isTemporaryPassword = false;
    if (!finalPassword) {
      const crypto = require('crypto');
      finalPassword = crypto.randomBytes(16).toString('base64').slice(0, 16);
      isTemporaryPassword = true;
    }
    
    // Find existing role or create new one
    let role = await Role.findOne({ where: { name: roleName || 'user' } });
    if (!role) {
      role = await Role.create({ name: roleName || 'user' });
    }
    
    // Password will be hashed by the model's beforeCreate hook
    const user = await User.create({
      email,
      fullname,
      password: finalPassword,
      roleId: role.id,
      passwordChangeRequired: isTemporaryPassword, // Require password change for admin-created users
    });

    // Queue welcome email (non-blocking)
    // Store the plain password temporarily for email (only if it was auto-generated)
    const passwordForEmail = isTemporaryPassword ? finalPassword : null;
    
    try {
      console.log(`[Register] Queuing signup email for ${user.email}, temporaryPassword: ${isTemporaryPassword ? 'YES' : 'NO'}`);
      const emailResult = await queueEmail({
        to: user.email,
        type: "SIGNUP",
        data: {
          fullname: user.fullname,
          temporaryPassword: passwordForEmail,
          loginUrl: `${frontendUrl || 'http://localhost:3000'}/login`,
          changePasswordUrl: `${frontendUrl || 'http://localhost:3000'}/change-password`,
        },
      });
      console.log(`[Register] Email queued successfully:`, emailResult);
    } catch (emailError) {
      console.error("[Register] Failed to queue signup email:", emailError);
      console.error("[Register] Email error details:", {
        message: emailError.message,
        stack: emailError.stack,
        to: user.email,
        type: "SIGNUP"
      });
      // Don't fail registration if email queue fails
    }

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: {
        id: user.id,
        email: user.email,
        fullname: user.fullname
      }
    });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ 
      success: false,
      message: "Failed to register user",
      error: process.env.NODE_ENV === "development" ? err.message : undefined
    });
  }
};

// LOGIN
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.scope('withPassword').findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({ 
        success: false,
        message: "Invalid credentials" 
      });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ 
        success: false,
        message: "Invalid credentials" 
      });
    }
    
    const userRole = await Role.findByPk(user.roleId);
    const token = generateToken({ id: user.id, email: user.email });

    // Create session (expires in 1 day)
    const session = await createSession(user.id);

    // Set session cookie
    res.cookie(SESSION_COOKIE_NAME, session.sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000 // 1 day in milliseconds
    });

    res.json({
      success: true,
      message: "Login successful",
      data: {
        token,
        sessionId: session.sessionId,
        user: {
          id: user.id,
          email: user.email,
          fullname: user.fullname,
          role: userRole ? userRole.name : null,
          passwordChangeRequired: user.passwordChangeRequired || false,
        },
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ 
      success: false,
      message: "Failed to login",
      error: process.env.NODE_ENV === "development" ? err.message : undefined
    });
  }
};

// OAUTH SUCCESS CALLBACK
exports.oauthSuccess = async (req, res) => {
  try {
    if (!req.user) {
      console.error("OAuth success but no user in request");
      return res.redirect(`${frontendUrl}/login?error=oauth_failed`);
    }

    const user = req.user;
    const token = generateToken({ id: user.id, email: user.email }, { expiresIn: "1d" });
    
    // Get user role
    const userRole = await Role.findByPk(user.roleId);
    
    // Create session (expires in 1 day)
    const session = await createSession(user.id);

    // Set session cookie
    res.cookie(SESSION_COOKIE_NAME, session.sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000 // 1 day in milliseconds
    });
    
    const userData = {
      id: user.id,
      email: user.email,
      fullname: user.fullname,
      role: userRole ? userRole.name : null,
    };
    // Redirect to frontend with token and user data
    const userParam = encodeURIComponent(JSON.stringify(userData));
    res.redirect(`${frontendUrl}/auth/callback?token=${token}&user=${userParam}&sessionId=${session.sessionId}`);
  } catch (error) {
    console.error("OAuth success callback error:", error);
    res.redirect(`${frontendUrl}/login?error=oauth_failed`);
  }
};

// CHANGE PASSWORD
exports.changePassword = async (req, res) => {
  try {
    const userId = req.currentUser?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }

    const { currentPassword, newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 6 characters"
      });
    }

    const user = await User.scope('withPassword').findByPk(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // If password change is required (temporary password), skip current password check
    if (user.passwordChangeRequired) {
      // User is changing from temporary password - no need to verify current password
      await user.update({
        password: newPassword,
        passwordChangeRequired: false
      });
    } else {
      // Regular password change - verify current password
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          message: "Current password is required"
        });
      }

      const match = await bcrypt.compare(currentPassword, user.password);
      if (!match) {
        return res.status(401).json({
          success: false,
          message: "Current password is incorrect"
        });
      }

      await user.update({
        password: newPassword,
        passwordChangeRequired: false
      });
    }

    res.json({
      success: true,
      message: "Password changed successfully"
    });
  } catch (err) {
    console.error("Change password error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to change password",
      error: process.env.NODE_ENV === "development" ? err.message : undefined
    });
  }
};

// LOGOUT
exports.logout = async (req, res) => {
  try {
    const sessionId = req.cookies?.[SESSION_COOKIE_NAME] || req.headers['x-session-id'];
    
    if (sessionId) {
      await deleteSession(sessionId);
    }

    // Clear session cookie
    res.clearCookie(SESSION_COOKIE_NAME);

    res.json({
      success: true,
      message: "Logout successful"
    });
  } catch (err) {
    console.error("Logout error:", err);
    res.status(500).json({ 
      success: false,
      message: "Failed to logout",
      error: process.env.NODE_ENV === "development" ? err.message : undefined
    });
  }
};
