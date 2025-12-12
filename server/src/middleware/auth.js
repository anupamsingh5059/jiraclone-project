// checks session in MongoDB and attaches user to req
let getSession;
try {
  const sessionService = require('../services/session');
  getSession = sessionService.getSession;
} catch (err) {
  // Session service not available - will use JWT only
  getSession = null;
}
const { User, Role } = require('../models');
const jwt = require('jsonwebtoken');

const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME;

async function authenticate(req, res, next) {
  try {
    // If session service is not available, skip session-based auth
    if (!getSession) {
      req.currentUser = null;
      return next();
    }

    const sessionId = req.cookies?.[SESSION_COOKIE_NAME] || req.header('x-session-id');
    if (!sessionId) {
      req.currentUser = null;
      return next();
    }

    const session = await getSession(sessionId);
    if (!session) {
      req.currentUser = null;
      return next();
    }

    // optionally check expiresAt (Mongo TTL will also remove expired docs)
    if (session.expiresAt && new Date(session.expiresAt) < new Date()) {
      req.currentUser = null;
      return next();
    }

    // load user from Postgres
    const user = await User.findByPk(session.userId, { include: [{ model: Role }] });
    if (!user) {
      req.currentUser = null;
      return next();
    }

    // attach
    req.currentUser = {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.Role ? user.Role.name : null
    };
    req.session = session;
    next();
  } catch (err) {
    next(err);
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
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith('Bearer ') 
      ? authHeader.substring(7) 
      : req.body?.token || req.query?.token;

    if (!token) {
      req.currentUser = null;
      return next();
    }

    // Verify the token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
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
    return res.status(401).json({ message: 'Unauthorized - Invalid or missing token' });
  }
  next();
}

module.exports = {
  authenticate,
  requireAuth,
  authenticateJWT,
  requireJWT
};
