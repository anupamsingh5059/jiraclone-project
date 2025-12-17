const { User, Role } = require('../models');
const jwt = require('jsonwebtoken');
const { getSession } = require('../services/session');

const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || 'sessionId';

// Session-based authentication middleware
async function authenticate(req, res, next) {
  try {
    // Get session ID from cookie or header
    const sessionId = req.cookies?.[SESSION_COOKIE_NAME] || req.headers['x-session-id'];
    
    if (!sessionId) {
      req.currentUser = null;
      return next();
    }

    // Get session from MongoDB
    const session = await getSession(sessionId);
    
    if (!session) {
      // Session expired or doesn't exist
      req.currentUser = null;
      // Clear invalid session cookie
      res.clearCookie(SESSION_COOKIE_NAME);
      return next();
    }

    // Check if session is expired
    if (session.expiresAt && new Date(session.expiresAt) < new Date()) {
      req.currentUser = null;
      res.clearCookie(SESSION_COOKIE_NAME);
      return next();
    }

    // Load user from database
    const user = await User.findByPk(session.userId, { 
      include: [{ model: Role }] 
    });

    if (!user) {
      req.currentUser = null;
      res.clearCookie(SESSION_COOKIE_NAME);
      return next();
    }

    // Attach user to request
    req.currentUser = {
      id: user.id,
      email: user.email,
      fullname: user.fullname,
      role: user.Role ? user.Role.name : null
    };
    req.session = session;
    next();
  } catch (err) {
    console.error('Authentication error:', err);
    next();
  }
}

function requireAuth(req, res, next) {
  if (!req.currentUser) return res.status(401).json({ message: 'Unauthorized' });
  next();
}

// JWT Token validation middleware
async function authenticateJWT(req, res, next) {
  try {
    // Get token from Authorization header (Bearer token) or from request body/query
    const authHeader = req.headers?.authorization;
    const token = authHeader?.startsWith('Bearer ') 
      ? authHeader.substring(7) 
      : req.body?.token || req.query?.token;

    if (!token) {
      req.currentUser = null;
      return next();
    }

    // Check if JWT_SECRET is set
    if (!process.env.JWT_SECRET) {
      console.error('[Auth] JWT_SECRET is not set in environment variables');
      req.currentUser = null;
      return next();
    }

    // Verify the token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (verifyError) {
      console.log('[Auth] Token verification failed:', verifyError.name, verifyError.message);
      req.currentUser = null;
      return next();
    }
    
    // Load user from database
    const user = await User.findByPk(decoded.id, { 
      include: [{ model: Role }] 
    });

    if (!user) {
      req.currentUser = null;
      return next();
    }

    // Attach user to request
    req.currentUser = {
      id: user.id,
      email: user.email,
      fullname: user.fullname,
      role: user.Role ? user.Role.name : null
    };
    req.token = token;
    next();
  } catch (err) {
    // Token is invalid or expired
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      req.currentUser = null;
      return next();
    }
    next(err);
  }
}

// Require JWT authentication (stricter than authenticateJWT)
function requireJWT(req, res, next) {
  if (!req.currentUser) {
    return res.status(401).json({ 
      success: false,
      message: 'Unauthorized - Invalid or missing token' 
    });
  }
  next();
}

module.exports = {
  authenticate,
  requireAuth,
  authenticateJWT,
  requireJWT
};
