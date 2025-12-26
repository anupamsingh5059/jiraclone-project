const { createClient } = require('redis');
const { sendMail } = require('./emailService');

// Redis client for email queue
let redisClient = null;
let isConnected = false;

// Initialize Redis connection
const initRedis = async () => {
  try {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    redisClient = createClient({ url: redisUrl });

    redisClient.on('error', (err) => {
      console.error('Redis Client Error:', err);
      isConnected = false;
    });

    redisClient.on('connect', () => {
      console.log('✅ Redis connected');
      isConnected = true;
    });

    redisClient.on('disconnect', () => {
      console.log('Redis disconnected');
      isConnected = false;
    });

    await redisClient.connect();
    return redisClient;
  } catch (error) {
    console.error('Failed to connect to Redis:', error);
    isConnected = false;
    return null;
  }
};

// Queue name for emails
const EMAIL_QUEUE_KEY = 'email:queue';

// Add email to queue
const enqueueEmail = async ({ to, type, data }) => {
  try {
    if (!redisClient || !isConnected) {
      // If Redis is not available, send email directly (fallback)
      console.warn('Redis not available, sending email directly');
      return await sendMail({ to, type, data });
    }

    const emailJob = {
      to,
      type,
      data,
      createdAt: new Date().toISOString(),
      attempts: 0,
      maxAttempts: 3,
    };

    await redisClient.lPush(EMAIL_QUEUE_KEY, JSON.stringify(emailJob));
    console.log(`Email queued for ${to} (type: ${type})`);
    return { queued: true, to, type };
  } catch (error) {
    console.error('Error queuing email:', error);
    // Fallback to direct send if queue fails
    try {
      return await sendMail({ to, type, data });
    } catch (sendError) {
      console.error('Failed to send email directly:', sendError);
      throw sendError;
    }
  }
};

// Process email from queue
const processEmailQueue = async () => {
  if (!redisClient || !isConnected) {
    console.warn('Redis not connected, cannot process email queue');
    return;
  }

  try {
    // Move email from queue to processing (with timeout)
    const emailJobStr = await redisClient.brPop(
      redisClient.commandOptions({ isolated: true }),
      EMAIL_QUEUE_KEY,
      5 // Block for 5 seconds
    );

    if (!emailJobStr || !emailJobStr.element) {
      return; // No emails in queue
    }

    const emailJob = JSON.parse(emailJobStr.element);
    const { to, type, data, attempts = 0, maxAttempts = 3 } = emailJob;

    try {
      // Send the email
      await sendMail({ to, type, data });
      console.log(`✅ Email sent successfully to ${to} (type: ${type})`);
    } catch (error) {
      console.error(`Failed to send email to ${to}:`, error.message);
      
      // Retry if attempts haven't exceeded max
      if (attempts < maxAttempts) {
        const retryJob = {
          ...emailJob,
          attempts: attempts + 1,
          lastError: error.message,
          retryAt: new Date(Date.now() + (attempts + 1) * 60000).toISOString(), // Exponential backoff
        };
        
        // Add back to queue for retry
        await redisClient.lPush(EMAIL_QUEUE_KEY, JSON.stringify(retryJob));
        console.log(`Email queued for retry (attempt ${attempts + 1}/${maxAttempts})`);
      } else {
        console.error(`Email failed after ${maxAttempts} attempts:`, emailJob);
        // Could log to a failed emails list here
      }
    }
  } catch (error) {
    console.error('Error processing email queue:', error);
  }
};

// Start email queue worker
const startEmailWorker = async () => {
  await initRedis();
  
  if (!isConnected) {
    console.warn('Redis not connected, email worker not started');
    return;
  }

  console.log('📧 Email queue worker started');
  
  // Process queue continuously
  const processQueue = async () => {
    while (isConnected) {
      try {
        await processEmailQueue();
      } catch (error) {
        console.error('Error in email queue worker:', error);
        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, 5000));
      }
    }
  };

  // Start processing
  processQueue();
};

// Get queue stats
const getQueueStats = async () => {
  if (!redisClient || !isConnected) {
    return { connected: false, queueLength: 0 };
  }

  try {
    const queueLength = await redisClient.lLen(EMAIL_QUEUE_KEY);
    return {
      connected: true,
      queueLength,
    };
  } catch (error) {
    console.error('Error getting queue stats:', error);
    return { connected: false, queueLength: 0, error: error.message };
  }
};

// Graceful shutdown
const closeRedis = async () => {
  if (redisClient && isConnected) {
    await redisClient.quit();
    console.log('Redis connection closed');
  }
};

module.exports = {
  initRedis,
  enqueueEmail,
  processEmailQueue,
  startEmailWorker,
  getQueueStats,
  closeRedis,
  isConnected: () => isConnected,
};

