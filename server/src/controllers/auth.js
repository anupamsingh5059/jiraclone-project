const User = require('../models/userModel');
const Role = require('../models/roleModel');
const bcrypt = require('bcryptjs');
const { createSession } = require('../services/session');

const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || 'sid';
const SESSION_TTL_DAYS = Number.parseInt(process.env.SESSION_TTL_DAYS || '7', 10);

async function signup(req, res, next) {
  try {
    if (!req.body.email || !req.body.fullname || !req.body.password) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    const { email, fullname, password, role = 'user' } = req.body;

    const existing = await User.findOne({ where: { email } });
    if (existing) return res.status(409).json({ message: 'Email already used' });

    // Get or create role
    const roleObj = await Role.findOrCreate({ where: { name: role }, defaults: { name: role } });
    const user = await User.create({ email, fullname, password, roleId: roleObj[0].id });

    // create session
    const sessionId = await createSession(String(user.id), SESSION_TTL_DAYS, { ip: req.ip });
    // set cookie
    const cookieOptions = {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_TTL_DAYS * 24 * 60 * 60 * 1000
    };
    if (process.env.NODE_ENV === 'production') cookieOptions.secure = true;

    res.cookie(SESSION_COOKIE_NAME, sessionId, cookieOptions);
    // respond minimal user data
    res.status(201).json({
      id: user.id,
      email: user.email,
      fullname: user.fullname,
      role: roleObj[0].name
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  const { email, password } = req.body;
  try {
    if (!email || !password) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    // include password scope
    const user = await User.scope('withPassword').findOne({ where: { email } });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ message: 'Invalid credentials' });

    const roleObj = await Role.findByPk(user.roleId);

    const sessionId = await createSession(String(user.id), SESSION_TTL_DAYS, { ip: req.ip });

    const cookieOptions = {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_TTL_DAYS * 24 * 60 * 60 * 1000
    };
    if (process.env.NODE_ENV === 'production') cookieOptions.secure = true;

    res.cookie(SESSION_COOKIE_NAME, sessionId, cookieOptions);

    res.json({
      id: user.id,
      email: user.email,
      username: user.username,
      role: roleObj ? roleObj.name : null
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  signup,
  login
};
