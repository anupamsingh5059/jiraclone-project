const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

// Session schema with 1-day TTL
const sessionSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true,
    unique: true,
    default: () => uuidv4()
  },
  userId: {
    type: String,
    required: true,
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date,
    required: true,
    default: () => new Date(Date.now() + 24 * 60 * 60 * 1000) // 1 day from now
  }
});

// Create TTL index for automatic deletion of expired documents
// MongoDB will automatically delete documents when expiresAt date is reached
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Session = mongoose.model('Session', sessionSchema);

// Create a new session
async function createSession(userId) {
  try {
    const session = new Session({
      userId: userId.toString(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 1 day from now
    });
    await session.save();
    return session;
  } catch (error) {
    console.error('Error creating session:', error);
    throw error;
  }
}

// Get session by sessionId
async function getSession(sessionId) {
  try {
    const session = await Session.findOne({ sessionId });
    
    // Check if session exists and is not expired
    if (!session) {
      return null;
    }
    
    if (session.expiresAt && new Date(session.expiresAt) < new Date()) {
      // Session expired, delete it
      await Session.deleteOne({ sessionId });
      return null;
    }
    
    return session;
  } catch (error) {
    console.error('Error getting session:', error);
    return null;
  }
}

// Delete session
async function deleteSession(sessionId) {
  try {
    await Session.deleteOne({ sessionId });
    return true;
  } catch (error) {
    console.error('Error deleting session:', error);
    return false;
  }
}

// Delete all sessions for a user
async function deleteUserSessions(userId) {
  try {
    await Session.deleteMany({ userId: userId.toString() });
    return true;
  } catch (error) {
    console.error('Error deleting user sessions:', error);
    return false;
  }
}

module.exports = {
  createSession,
  getSession,
  deleteSession,
  deleteUserSessions
};

