const { body, param, query, validationResult } = require('express-validator');

/**
 * Validation result handler middleware
 * Must be called after validation rules
 */
exports.validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

/**
 * Validation rules for user registration
 * Password is optional - if provided, it must meet requirements
 * If not provided, a secure password will be generated (for admin-created users)
 */
exports.registerValidator = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .optional({ nullable: true, checkFalsy: true })
    .custom((value) => {
      // If password is provided, validate it strictly
      if (value) {
        if (value.length < 8) {
          throw new Error('Password must be at least 8 characters long');
        }
        if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(value)) {
          throw new Error('Password must contain at least one uppercase letter, one lowercase letter, and one number');
        }
      }
      return true;
    }),
  body('fullname')
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters'),
  body('roleName')
    .optional()
    .isIn(['user', 'admin', 'manager'])
    .withMessage('Invalid role name')
];

/**
 * Validation rules for user login
 */
exports.loginValidator = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

/**
 * Validation rules for user update
 */
exports.updateUserValidator = [
  param('id')
    .notEmpty()
    .withMessage('User ID is required'),
  body('email')
    .optional()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('fullname')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters'),
  body('roleName')
    .optional()
    .isIn(['user', 'admin', 'manager'])
    .withMessage('Invalid role name')
];

/**
 * Validation rules for project creation
 */
exports.createProjectValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Project name is required')
    .isLength({ min: 1, max: 255 })
    .withMessage('Project name must be between 1 and 255 characters'),
  body('projectLeadId')
    .notEmpty()
    .withMessage('Project lead ID is required'),
  body('category')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Category must be less than 100 characters'),
  body('status')
    .optional()
    .isIn(['Active', 'Inactive', 'Archived'])
    .withMessage('Invalid project status')
];

/**
 * Validation rules for task creation
 */
exports.createTaskValidator = [
  body('projectId')
    .notEmpty()
    .withMessage('Project ID is required'),
  body('summary')
    .trim()
    .notEmpty()
    .withMessage('Task summary is required')
    .isLength({ min: 1, max: 500 })
    .withMessage('Task summary must be between 1 and 500 characters'),
  body('description')
    .optional()
    .trim(),
  body('workType')
    .optional()
    .isIn(['task', 'bug', 'story', 'epic'])
    .withMessage('Invalid work type'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high', 'critical'])
    .withMessage('Invalid priority'),
  body('statusId')
    .optional(),
  body('assigneeId')
    .optional(),
  body('dueDate')
    .optional()
    .isISO8601()
    .withMessage('Due date must be a valid ISO 8601 date')
];

/**
 * Validation rules for task update
 */
exports.updateTaskValidator = [
  param('id')
    .notEmpty()
    .withMessage('Task ID is required'),
  body('summary')
    .optional()
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Task summary must be between 1 and 500 characters'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Invalid priority'),
  body('statusId')
    .optional()
];

/**
 * Validation rules for comment creation
 */
exports.createCommentValidator = [
  body('taskId')
    .notEmpty()
    .withMessage('Task ID is required'),
  body('content')
    .optional()
    .trim(),
  body('parentCommentId')
    .optional(),
  body('reference')
    .optional()
    .isArray()
    .withMessage('Reference must be an array')
];

/**
 * Validation rules for pagination
 */
exports.paginationValidator = [
  query('offset')
    .optional({ nullable: true, checkFalsy: true })
    .custom((value) => {
      if (value === undefined || value === null || value === '') {
        return true;
      }
      const num = parseInt(value, 10);
      if (isNaN(num) || num < 0) {
        throw new Error('Offset must be a non-negative integer');
      }
      return true;
    }),
  query('limit')
    .optional({ nullable: true, checkFalsy: true })
    .custom((value) => {
      if (value === undefined || value === null || value === '') {
        return true;
      }
      const num = parseInt(value, 10);
      if (isNaN(num) || num < 1 || num > 1000) {
        throw new Error('Limit must be between 1 and 1000');
      }
      return true;
    })
];

/**
 * Validation rules for ID parameters
 */
exports.idParamValidator = [
  param('id')
    .notEmpty()
    .withMessage('ID is required')
    .isUUID()
    .withMessage('ID must be a valid UUID')
];

/**
 * Validation rules for projectId parameter
 */
exports.projectIdParamValidator = [
  param('projectId')
    .notEmpty()
    .withMessage('Project ID is required')
    .isUUID()
    .withMessage('Project ID must be a valid UUID')
];

/**
 * Validation rules for taskId parameter
 */
exports.taskIdParamValidator = [
  param('taskId')
    .notEmpty()
    .withMessage('Task ID is required')
    .isUUID()
    .withMessage('Task ID must be a valid UUID')
];

/**
 * Validation rules for statusId parameter
 */
exports.statusIdParamValidator = [
  param('statusId')
    .notEmpty()
    .withMessage('Status ID is required')
    .isUUID()
    .withMessage('Status ID must be a valid UUID')
];

