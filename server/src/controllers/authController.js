const bcrypt = require("bcryptjs");
const { User, Role } = require("../models");
const generateToken = require("../utils/generateToken");

const frontendUrl = process.env.FRONTEND_URL;

// REGISTER
exports.register = async (req, res) => {
  try {
    const { email, fullname, password } = req.body;

    const userExists = await User.findOne({ where: { email } });
    if (userExists) return res.status(400).json({ message: "User already exists" });
     const role = await Role.create({ name: 'user' });
    // Password will be hashed by the model's beforeCreate hook
    const user = await User.create({
      email,
      fullname,
      password,
      roleId: role.id,
    });

    res.json({
      message: "User registered",
      token: generateToken(user),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// LOGIN
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.scope('withPassword').findOne({ where: { email } });
    if (!user) return res.status(400).json({ message: "Invalid credentials" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: "Invalid credentials" });
    
    const userRole = await Role.findByPk(user.roleId);
    const token = generateToken(user);

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        email: user.email,
        fullname: user.fullname,
        role: userRole ? userRole.name : null,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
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
    const token = generateToken(user);
    
    // Get user role
    const userRole = await Role.findByPk(user.roleId);
    
    const userData = {
      id: user.id,
      email: user.email,
      fullname: user.fullname,
      role: userRole ? userRole.name : null,
    };
    // Redirect to frontend with token and user data
    const userParam = encodeURIComponent(JSON.stringify(userData));
    res.redirect(`${frontendUrl}/auth/callback?token=${token}&user=${userParam}`);
  } catch (error) {
    console.error("OAuth success callback error:", error);
    res.redirect(`${frontendUrl}/login?error=oauth_failed`);
  }
};
