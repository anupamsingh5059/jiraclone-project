const fs = require("fs");
const fsPromises = require("fs").promises;
const path = require("path");

// Image mime types
const IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/svg+xml"
]);

const processUploadedFiles = async (files, options = {}) => {
  const { req, projectKey = "", validateImagesOnly = false } = options;

  if (!files || files.length === 0) {
    return [];
  }

  // Validate images only if requested (for CKEditor single file uploads)
  if (validateImagesOnly && files.length === 1) {
    if (!IMAGE_MIME_TYPES.has(files[0].mimetype)) {
      throw new Error("Invalid file type. Only images are allowed.");
    }
  }

  // Ensure uploads directory structure exists
  const uploadsDir = "uploads";
  const imageDir = path.join(uploadsDir, "image");
  const attachmentDir = path.join(uploadsDir, "attachment");

  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  if (!fs.existsSync(imageDir)) {
    fs.mkdirSync(imageDir, { recursive: true });
  }
  if (!fs.existsSync(attachmentDir)) {
    fs.mkdirSync(attachmentDir, { recursive: true });
  }

  const processedFiles = [];

  for (const file of files) {
    const ext = path.extname(file.originalname);
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).slice(2);

    // Determine if file is an image or attachment
    const isImage = IMAGE_MIME_TYPES.has(file.mimetype);
    const folder = isImage ? "image" : "attachment";

    // Generate filename with optional projectKey prefix
    const fileName = projectKey
      ? `${projectKey}_${timestamp}${ext}`
      : `${timestamp}-${randomStr}${ext}`;

    const filePath = path.join(uploadsDir, folder, fileName);

    // Write file to disk
    await fsPromises.writeFile(filePath, file.buffer);

    // Generate URL using request protocol and host, or fallback
    let fileUrl;
    if (req) {
      fileUrl = `${req.protocol}://${req.get("host")}/uploads/${folder}/${fileName}`;
    } else {
      const baseUrl = process.env.API_URL || "http://localhost:3000";
      fileUrl = `${baseUrl}/uploads/${folder}/${fileName}`;
    }

    processedFiles.push({
      url: fileUrl,
      path: `/uploads/${folder}/${fileName}`,
      originalName: file.originalname,
      filename: fileName,
      mimetype: file.mimetype,
      size: file.size,
      uploadedAt: new Date().toISOString(),
    });
  }

  return processedFiles;
};

const extractFilesFromRequest = (req) => {
  let files = [];
  if (req.files) {
    if (Array.isArray(req.files)) {
      files = req.files;
    } else if (req.files.attachments) {
      files = Array.isArray(req.files.attachments)
        ? req.files.attachments
        : [req.files.attachments];
    } else if (req.files.upload) {
      files = Array.isArray(req.files.upload)
        ? req.files.upload
        : [req.files.upload];
    }
  }
  return files;
};

const getProjectKey = async (projectId) => {
  if (!projectId) {
    return "";
  }

  try {
    const { Project } = require("../models/index.js");
    const project = await Project.findByPk(projectId, {
      attributes: ["id", "name", "key"],
    });
    return project?.key || "";
  } catch (error) {
    console.error("Error fetching project key:", error);
    return "";
  }
};

const formatFileData = (file) => {
  return {
    filename: file.filename,
    originalName: file.originalname,
    path: `/uploads/${file.filename}`,
    mimetype: file.mimetype,
    size: file.size,
    uploadedAt: new Date().toISOString(),
  };
};

const formatFilesData = (files) => {
  if (!files || files.length === 0) {
    return [];
  }
  return files.map((file) => formatFileData(file));
};

const getFileUrl = (file) => {
  const baseUrl = process.env.API_URL || "http://localhost:3000";
  return `${baseUrl}/uploads/${file.filename}`;
};

const handleUploadError = (error, res) => {
  if (error.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({
      success: false,
      error: "File too large. Maximum size is 50MB",
    });
  }
  if (error.code === "LIMIT_FILE_COUNT") {
    return res.status(400).json({
      success: false,
      error: "Too many files. Maximum is 10 files",
    });
  }
  return res.status(400).json({
    success: false,
    error: error.message || "File upload error",
  });
};

module.exports = {
  processUploadedFiles,
  extractFilesFromRequest,
  getProjectKey,
  formatFileData,
  formatFilesData,
  getFileUrl,
  handleUploadError,
  IMAGE_MIME_TYPES,
};

