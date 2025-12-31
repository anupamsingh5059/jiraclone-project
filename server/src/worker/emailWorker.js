const { Worker } = require('bullmq');
const IORedis = require('ioredis');
const { sendMail } = require('../services/notifications/emailService');

let emailWorker = null;
let redisConnection = null;

const getRedisConnection = () => {
  if (!redisConnection) {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    redisConnection = new IORedis(redisUrl, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    });

    redisConnection.on('error', (err) => {
      console.error('Redis Worker Connection Error:', err);
    });

    redisConnection.on('connect', () => {
      console.log('✅ Redis connected for email worker');
    });
  }
  return redisConnection;
};

const startEmailWorker = async () => {
  try {
    if (emailWorker) {
      console.log('Email worker already started');
      return emailWorker;
    }

    const connection = getRedisConnection();

    // Quick health check: try pinging Redis and skip starting the worker if unavailable
    try {
      const pingPromise = connection.ping();
      const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Redis ping timeout')), 2000));
      await Promise.race([pingPromise, timeout]);
    } catch (err) {
      console.warn('⚠️  Redis not available — skipping email worker:', err.message);
      return null;
    }
    
    emailWorker = new Worker(
      'email',
      async (job) => {
        const { to, type, data } = job.data;
        
        try {
          console.log(`[Email Worker] ===== Processing Email Job =====`);
          console.log(`[Email Worker] Job ID: ${job.id}`);
          console.log(`[Email Worker] Recipient: ${to}`);
          console.log(`[Email Worker] Email Type: ${type}`);
          console.log(`[Email Worker] Task URL: ${data?.taskUrl || 'N/A'}`);
          console.log(`[Email Worker] Task Summary: ${data?.taskSummary || 'N/A'}`);
          console.log(`[Email Worker] Actor: ${data?.actorName || 'N/A'}`);
          
          await sendMail({ to, type, data });
          
          console.log(`[Email Worker] ✅ Email sent successfully to ${to} (type: ${type})`);
          console.log(`[Email Worker] ===== Email Job Complete =====`);
          return { success: true, to, type };
        } catch (error) {
          console.error(`[Email Worker] ❌ Failed to send email to ${to}:`, error.message);
          console.error(`[Email Worker] Error stack:`, error.stack);
          
          // Log helpful instructions for email setup errors
          if (error.message && (error.message.includes('MAIL_USER') || error.message.includes('MAIL_PASS'))) {
            console.error(`\n📧 EMAIL SETUP REQUIRED:`);
            console.error(`   Please configure the following environment variables:`);
            console.error(`   - MAIL_USER: Your email address (e.g., your-email@gmail.com)`);
            console.error(`   - MAIL_PASS: Your email app password`);
            console.error(`   - MAIL_FROM: Optional, defaults to MAIL_USER`);
            console.error(`   - SMTP_HOST: Optional, defaults to smtp.gmail.com`);
            console.error(`   - SMTP_PORT: Optional, defaults to 587`);
            console.error(`   - SMTP_SECURE: Optional, defaults to false\n`);
          }
          
          throw error;
        }
      },
      {
        connection,
        concurrency: 5,
        limiter: {
          max: 10,
          duration: 1000,
        },
      }
    );

    emailWorker.on('completed', (job) => {
      console.log(`Email job ${job.id} completed`);
    });

    emailWorker.on('failed', (job, err) => {
      console.error(`Email job ${job.id} failed:`, err.message);
    });

    emailWorker.on('error', (err) => {
      console.error('Email worker error:', err);
    });

    console.log('📧 Email worker started');
    return emailWorker;
  } catch (error) {
    console.error('Failed to start email worker:', error);
    throw error;
  }
};

const stopEmailWorker = async () => {
  try {
    if (emailWorker) {
      await emailWorker.close();
      emailWorker = null;
      console.log('Email worker stopped');
    }
    if (redisConnection) {
      await redisConnection.quit();
      redisConnection = null;
    }
  } catch (error) {
    console.error('Error stopping email worker:', error);
  }
};

module.exports = {
  startEmailWorker,
  stopEmailWorker,
};

