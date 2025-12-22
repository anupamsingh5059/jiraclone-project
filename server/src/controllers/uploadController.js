const { getFileUrl } = require("../utils/uploadUtils");

/**
 * Handle editor file upload (for CKEditor - handles both images and files)
 * Accepts field name: "image", "file", or any other name
 * Returns format: { url: "...", filename: "...", size: ... }
 */
exports.uploadEditorFile = (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const url = getFileUrl(req.file);
    const isImage = req.file.mimetype.startsWith("image/");

    // Return consistent format for both images and files
    const response = {
      url,
      filename: req.file.originalname,
      size: req.file.size,
    };

    // For images, CKEditor expects just { url } format
    // For files, we include additional metadata
    if (isImage) {
      res.json({ url });
    } else {
      res.json(response);
    }
  } catch (error) {
    console.error("Editor file upload error:", error);
    res.status(500).json({ error: "Failed to upload file" });
  }
};

