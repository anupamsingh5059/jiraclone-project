// stores sessions in MongoDB
const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const sessionSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, index: true, unique: true },
  userId: { type: String, required: true, index: true }, // user's UUID from Postgres
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
});

// TTL index will be handled by expiresAt (we can also create a TTL index)
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Session = mongoose.models.Session || mongoose.model('Session', sessionSchema);

async function createSession(userId, ttlDays = 1) {
  const sessionId = uuidv4();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1000);
  await Session.create({ sessionId, userId, expiresAt });
  return sessionId;
}

async function getSession(sessionId) {
  if (!sessionId) return null;
  return Session.findOne({ sessionId }).lean();
}

async function invalidateSession(sessionId) {
  return Session.deleteOne({ sessionId });
}

module.exports = {
  Session,
  createSession,
  getSession,
  invalidateSession
};
