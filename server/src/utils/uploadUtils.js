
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
  formatFileData,
  formatFilesData,
  getFileUrl,
  handleUploadError,
};

