
exports.findResourceById = async (Model, id, options = {}) => {
  try {
    return await Model.findByPk(id, options);
  } catch (error) {
    console.error(`Error finding ${Model.name} by ID:`, error);
    return null;
  }
};

exports.findResourceOr404 = async (res, Model, id, options = {}, resourceName = null) => {
  const resource = await exports.findResourceById(Model, id, options);
  
  if (!resource) {
    const name = resourceName || Model.name;
    res.status(404).json({
      success: false,
      message: `${name} not found`,
    });
    return null;
  }
  
  return resource;
};

exports.isResourceOwner = (resource, userIdField, userId) => {
  if (!resource || !userId) return false;
  return String(resource[userIdField]) === String(userId);
};

exports.checkResourceOwnership = (res, resource, userIdField, userId, message = "You don't have permission to access this resource") => {
  if (!exports.isResourceOwner(resource, userIdField, userId)) {
    res.status(403).json({
      success: false,
      message,
    });
    return false;
  }
  return true;
};


exports.asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

