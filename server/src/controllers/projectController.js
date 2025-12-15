const { Project, User, Role } = require("../models");

// Generate unique project key from name
// Uses first 3 letters and appends numbers if needed to ensure uniqueness
const generateUniqueProjectKey = async (name) => {
  if (!name || typeof name !== 'string') {
    return '';
  }
  
  const words = name.trim().split(/\s+/).filter(word => word.length > 0);
  
  if (words.length === 0) {
    return '';
  }
  
  // Generate base key from first 3 letters (first letter of each word, up to 3 words)
  let baseKey = words
    .slice(0, 3)
    .map(word => word.charAt(0).toUpperCase())
    .join('');
  
  // If base key is empty, use first character of first word
  if (!baseKey) {
    baseKey = words[0].charAt(0).toUpperCase();
  }
  
  // Check if base key exists
  let key = baseKey;
  let exists = await Project.findOne({ where: { key } });
  
  if (!exists) {
    return key;
  }
  
  // Key exists, need to make it unique by appending numbers
  // Strategy based on base key length (max 3 chars total):
  // - 1 char base: can append up to 2 digits (A1, A12, A99)
  // - 2 char base: can append up to 1 digit (AB1, AB9)
  // - 3 char base: truncate to 2 chars and append 1 digit (ABC -> AB1)
  
  let counter = 1;
  const maxAttempts = 999; // Safety limit
  
  while (exists && counter <= maxAttempts) {
    if (baseKey.length === 1) {
      // 1 char: can use A1-A9 (2 chars) or A10-A99 (3 chars)
      const numStr = counter.toString();
      key = baseKey + numStr;
      // Ensure max 3 chars (A + up to 2 digits)
      if (key.length > 3) {
        key = baseKey + numStr.substring(numStr.length - 2);
      }
    } else if (baseKey.length === 2) {
      // 2 chars: can append 1 digit (AB1-AB9)
      const digit = counter <= 9 ? counter : (counter % 10 || 1);
      key = baseKey + digit;
    } else {
      // 3 chars: truncate to 2 and append 1 digit
      const digit = counter <= 9 ? counter : (counter % 10 || 1);
      key = baseKey.substring(0, 2) + digit;
    }
    
    exists = await Project.findOne({ where: { key } });
    counter++;
  }
  
  // Last resort: use first char + 2 digits (A01-A99)
  if (exists) {
    counter = 1;
    while (exists && counter <= 99) {
      key = baseKey.charAt(0) + counter.toString().padStart(2, '0');
      exists = await Project.findOne({ where: { key } });
      counter++;
    }
  }
  
  return key;
};

// Create a new project
exports.createProject = async (req, res) => {
  try {
    const { name, category, projectLeadId, status } = req.body;

    // Validate required fields
    if (!name || !projectLeadId) {
      return res.status(400).json({
        success: false,
        message: "Name and project lead are required"
      });
    }

    // Generate unique project key from name
    const key = await generateUniqueProjectKey(name);
    if (!key) {
      return res.status(400).json({
        success: false,
        message: "Unable to generate project key from name"
      });
    }

    // Verify project lead exists
    const projectLead = await User.findByPk(projectLeadId);
    if (!projectLead) {
      return res.status(404).json({
        success: false,
        message: "Project lead not found"
      });
    }

    // Create project
    const project = await Project.create({
      key,
      name,
      category: category || null,
      projectLeadId,
      status: status || 'Active',
    });

    // Fetch project with project lead details
    const projectWithLead = await Project.findByPk(project.id, {
      include: [{
        model: User,
        as: 'projectLead',
        attributes: ['id', 'email', 'fullname'],
        include: [{
          model: Role,
          attributes: ['id', 'name']
        }]
      }]
    });

    res.status(201).json({
      success: true,
      message: "Project created successfully",
      data: projectWithLead
    });
  } catch (error) {
    console.error("Create project error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create project",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

// Get all projects
exports.getAllProjects = async (req, res) => {
  try {
    const offset = Number.parseInt(req.query.offset) || 0;
    const limit = Number.parseInt(req.query.limit) || 10;
    const page = Math.floor(offset / limit) + 1;

    const { count, rows: projects } = await Project.findAndCountAll({
      limit,
      offset,
      include: [{
        model: User,
        as: 'projectLead',
        attributes: ['id', 'email', 'fullname'],
        include: [{
          model: Role,
          attributes: ['id', 'name']
        }]
      }],
      order: [["createdAt", "DESC"]]
    });

    res.json({
      success: true,
      data: projects,
      pagination: {
        page,
        limit,
        offset,
        total: count,
        pages: Math.ceil(count / limit),
      },
    });
  } catch (error) {
    console.error("Get all projects error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch projects",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

// Get project by ID
exports.getProjectById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Project ID is required"
      });
    }

    const project = await Project.findByPk(id, {
      include: [{
        model: User,
        as: 'projectLead',
        attributes: ['id', 'email', 'fullname'],
        include: [{
          model: Role,
          attributes: ['id', 'name']
        }]
      }]
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    res.json({
      success: true,
      data: project
    });
  } catch (error) {
    console.error("Get project by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch project",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

