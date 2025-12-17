const multer = require("multer");
const path = require("node:path");
const fs = require("node:fs");

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, "../../uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    const name = path.basename(file.originalname, ext);
    const sanitizedName = name.replaceAll(/[^a-zA-Z0-9]/g, "_"); 
    cb(null, `${sanitizedName}-${uniqueSuffix}${ext}`);
  },
});

// File filter - allow images, PDFs, and videos
const fileFilter = (req, file, cb) => {
  // Allowed file types
  const allowedMimes = [
    // Images
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/gif",
    "image/webp",
    "image/svg+xml",
    // PDFs
    "application/pdf",
    // Videos
    "video/mp4",
    "video/mpeg",
    "video/quicktime",
    "video/x-msvideo",
    "video/webm",
  ];

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error(
        `Invalid file type. Allowed types: images (JPEG, PNG, GIF, WebP, SVG), PDF, and videos (MP4, MPEG, QuickTime, AVI, WebM)`
      ),
      false
    );
  }
};

// Configure multer
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, 
    files: 10, // Max 10 files
  },
});

// Middleware for multiple file uploads
const uploadMultiple = (req, res, next) => {
  upload.any()(req, res, (err) => {
    if (err) {
      return next(err);
    }
    
    // Filter files to only include those from the "attachments" field
    if (req.files && req.files.length > 0) {
      req.files = req.files.filter(file => file.fieldname === "attachments");
      
      // Check file count limit
      if (req.files.length > 10) {
        const error = new Error("Too many files. Maximum is 10 files");
        error.code = "LIMIT_FILE_COUNT";
        return next(error);
      }
    }
    
    next();
  });
};

module.exports = {
  upload,
  uploadMultiple,
};

