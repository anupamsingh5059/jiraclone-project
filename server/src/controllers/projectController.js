const { Project, User, Role } = require("../models");

const generateUniqueProjectKey = async (name) => {
  if (!name || typeof name !== 'string') return '';

  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';

  // Build base: first letters of up to 3 words → max 3 chars
  let base = words
    .slice(0, 3)
    .map(w => w[0].toUpperCase())
    .join('');

  if (!base) base = words[0][0].toUpperCase();

  const exists = async (key) => !!(await Project.findOne({ where: { key } }));

  if (!(await exists(base))) {
    return base;
  }

  // Determine prefix based on original base length
  const prefix = base.length >= 3 ? base.slice(0, 2) : base;

  // 2. Try numbered variants (1 to 99)
  for (let i = 1; i <= 99; i++) {
    let candidate;

    if (base.length === 1) {
      // A → A01 to A99 (always 3 chars)
      candidate = base + i.toString().padStart(2, '0');
    } else if (base.length === 2) {
      // AB → AB1 to AB9 (only up to 9 to keep ≤3 chars)
      if (i > 9) break;
      candidate = base + i;
    } else {
      // ABC → AB1 to AB9
      if (i > 9) break;
      candidate = prefix + i;
    }

    if (!(await exists(candidate))) {
      return candidate;
    }
  }
  // If somehow all 99+ attempts fail (extremely rare), return empty
  return '';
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

