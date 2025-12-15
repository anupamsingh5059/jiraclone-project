const { User, Role } = require("../models");

// Get all users (with pagination)
exports.getAllUsers = async (req, res) => {
    try {
      const offset = Number.parseInt(req.query.offset) || 0;
      const limit = Number.parseInt(req.query.limit) || 10;
      const page = Math.floor(offset / limit) + 1;
  
      const { count, rows: users } = await User.findAndCountAll({
        limit,
        offset,
        attributes: { exclude: ["password"] }, // don't send password
        include: [{
          model: Role,
          attributes: ["id", "name"]
        }],
        order: [["createdAt", "DESC"]]        // latest first
      });
  
      res.json({
        success: true,
        data: users,
        pagination: {
          page,
          limit,
          offset,
          total: count,
          pages: Math.ceil(count / limit),
        },
      });
  
    } catch (error) {
      console.error("Get all users error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch users",
      });
  }
};

  
// Get single user by ID
exports.getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ 
        success: false,
        message: "User ID is required" 
      });
    }

    const user = await User.findByPk(id, {
      include: [{
        model: Role,
        attributes: ["id", "name"]
      }],
      attributes: { exclude: ["password"] }
    });

    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: "User not found" 
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error("Get user by ID error:", error);
    res.status(500).json({ 
      success: false,
      message: "Failed to fetch user",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

// Update user
exports.updateUser = async (req, res) => {
  try {
    const userId = req.params.id;
    const { email, fullname, roleName } = req.body;

    // 1. Find the user
    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    // 2. If roleName provided -> fetch roleId
    let newRoleId = user.roleId; // keep old if not changed
    if (roleName) {
      const role = await Role.findOne({ where: { name: roleName } });
      if (!role) {
        return res.status(400).json({ message: `Invalid role name: ${roleName}` });
      }
      newRoleId = role.id;
    }

    // 3. Update user
    await user.update({
      email: email ?? user.email,
      fullname: fullname ?? user.fullname,
      roleId: newRoleId
    });

    // 4. Fetch updated user with role
    const updatedUser = await User.findByPk(userId, {
      include: [{
        model: Role,
        attributes: ["id", "name"]
      }],
      attributes: { exclude: ["password"] }
    });

    res.json({ message: "User updated successfully", user: updatedUser });
  } catch (error) {
    console.error("Update Error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};


// Delete user
exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "User ID is required"
      });
    }

    // Prevent self-deletion
    if (id === req.currentUser.id) {
      return res.status(403).json({
        success: false,
        message: "You cannot delete your own account"
      });
    }

    const user = await User.findByPk(id, {
      include: [{ model: Role }]
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Prevent deleting other admins (unless current user is admin)
    if (user.Role.name === "admin" && req.userRole !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only admins can delete other admins"
      });
    }

    // Delete user
    await user.destroy();

    res.json({
      success: true,
      message: "User deleted successfully"
    });
  } catch (error) {
    console.error("Delete user error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete user",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

// Get all roles
exports.getAllRoles = async (req, res) => {
  try {
    const roles = await Role.findAll({
      attributes: ["id", "name"],
      order: [["id", "ASC"]]
    });

    res.json({
      success: true,
      data: roles
    });
  } catch (error) {
    console.error("Get roles error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch roles",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

