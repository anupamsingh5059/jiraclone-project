/**
 * Environment variable validation
 * Ensures all required environment variables are set before server starts
 */
function validateEnv() {
  const required = [
    'JWT_SECRET',
    'DB_NAME',
    'DB_USER',
    'MONGODB_URI'
  ];

  const missing = required.filter(key => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}\n` +
      'Please check your .env file and ensure all required variables are set.'
    );
  }

  // Validate optional but recommended variables
  const warnings = [];
  if (!process.env.DB_PASS && !process.env.DB_PASSWORD) {
    warnings.push('DB_PASS or DB_PASSWORD should be set for database connection');
  }
  if (!process.env.FRONTEND_URL) {
    warnings.push('FRONTEND_URL should be set for OAuth callbacks');
  }

  if (warnings.length > 0 && process.env.NODE_ENV === 'production') {
    console.warn('⚠️  Environment variable warnings:');
    warnings.forEach(warning => console.warn(`  - ${warning}`));
  }

  console.log('✅ Environment variables validated');
}

module.exports = { validateEnv };

