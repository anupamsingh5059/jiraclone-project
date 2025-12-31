const { Queue } = require('bullmq');
const IORedis = require('ioredis');

let emailQueue = null;
let redisConnection = null;

const getRedisConnection = () => {
  if (!redisConnection) {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    redisConnection = new IORedis(redisUrl, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    });

    redisConnection.on('error', (err) => {
      console.error('Redis Connection Error:', err);
    });

    redisConnection.on('connect', () => {
      console.log('✅ Redis connected for BullMQ');
    });
  }
  return redisConnection;
};

const getEmailQueue = async () => {
  if (emailQueue) return emailQueue;

  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  const testClient = new IORedis(redisUrl, { connectTimeout: 2000, enableReadyCheck: false });

  try {
    const pingPromise = testClient.ping();
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Redis ping timeout')), 2000));
    await Promise.race([pingPromise, timeout]);
    await testClient.quit();
  } catch (err) {
    console.warn('⚠️  Redis not available — email queue disabled:', err.message);
    try { await testClient.quit(); } catch (e) {}
    return null;
  }

  const connection = getRedisConnection();
  emailQueue = new Queue('email', {
    connection,
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      removeOnComplete: {
        age: 24 * 3600,
        count: 1000,
      },
      removeOnFail: {
        age: 7 * 24 * 3600,
      },
    },
  });

  return emailQueue;
};

const enqueueEmail = async ({ to, type, data }) => {
  try {
    const queue = await getEmailQueue();
    if (!queue) {
      console.warn('Email queue is disabled; skipping enqueue for', to);
      return { queued: false, to, type };
    }

    await queue.add('send-email', {
      to,
      type,
      data,
      createdAt: new Date().toISOString(),
    }, {
      jobId: `${type}-${to}-${Date.now()}`,
    });

    console.log(`Email queued for ${to} (type: ${type})`);
    return { queued: true, to, type };
  } catch (error) {
    console.error('Error queuing email:', error);
    throw error;
  }
};

const getQueueStats = async () => {
  try {
    const queue = await getEmailQueue();
    if (!queue) return { connected: false, error: 'Redis unavailable' };

    const [waiting, active, completed, failed] = await Promise.all([
      queue.getWaitingCount(),
      queue.getActiveCount(),
      queue.getCompletedCount(),
      queue.getFailedCount(),
    ]);

    return {
      connected: true,
      waiting,
      active,
      completed,
      failed,
    };
  } catch (error) {
    console.error('Error getting queue stats:', error);
    return { connected: false, error: error.message };
  }
};

const closeQueue = async () => {
  try {
    if (emailQueue) {
      await emailQueue.close();
      emailQueue = null;
    }
    if (redisConnection) {
      await redisConnection.quit();
      redisConnection = null;
    }
    console.log('Email queue and Redis connection closed');
  } catch (error) {
    console.error('Error closing queue:', error);
  }
};

module.exports = {
  enqueueEmail,
  getEmailQueue,
  getQueueStats,
  closeQueue,
  isConnected: () => redisConnection?.status === 'ready',
};
