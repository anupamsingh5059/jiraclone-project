
exports.sendSuccess = (res, data = null, message = "Success", statusCode = 200) => {
  const response = {
    success: true,
    message,
  };
  
  if (data !== null) {
    response.data = data;
  }
  
  return res.status(statusCode).json(response);
};


exports.sendError = (res, message = "Internal server error", statusCode = 500, error = null) => {
  const response = {
    success: false,
    message,
  };
  
  if (process.env.NODE_ENV === "development" && error) {
    response.error = error.message;
    response.stack = error.stack;
  }
  
  return res.status(statusCode).json(response);
};


exports.sendValidationError = (res, message = "Validation failed", errors = []) => {
  return res.status(400).json({
    success: false,
    message,
    errors,
  });
};


exports.sendNotFound = (res, resource = "Resource") => {
  return res.status(404).json({
    success: false,
    message: `${resource} not found`,
  });
};


exports.sendUnauthorized = (res, message = "Unauthorized") => {
  return res.status(401).json({
    success: false,
    message,
  });
};


exports.sendForbidden = (res, message = "Forbidden") => {
  return res.status(403).json({
    success: false,
    message,
  });
};

