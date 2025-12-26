# Email Service & Redis Setup Guide

This guide will help you set up Redis and the email service for your Jira Clone application.

## Prerequisites

- Node.js (>=18.0.0)
- npm (>=9.0.0)
- Redis server

## Step 1: Install Redis

### macOS (using Homebrew)
```bash
brew install redis
```

### Linux (Ubuntu/Debian)
```bash
sudo apt-get update
sudo apt-get install redis-server
```

### Linux (CentOS/RHEL)
```bash
sudo yum install redis
```

### Windows
Download and install from: https://github.com/microsoftarchive/redis/releases
Or use WSL (Windows Subsystem for Linux)

### Using Docker
```bash
docker run -d -p 6379:6379 --name redis redis:latest
```

## Step 2: Start Redis Server

### macOS/Linux
```bash
# Start Redis server
redis-server

# Or start as a background service
brew services start redis  # macOS
sudo systemctl start redis  # Linux
```

### Verify Redis is Running
```bash
redis-cli ping
# Should return: PONG
```

## Step 3: Install Dependencies

Navigate to the server directory and install npm packages:

```bash
cd server
npm install
```

This will install all dependencies including the `redis` package.

## Step 4: Configure Environment Variables

Create a `.env` file in the `server` directory (if it doesn't exist) and add the following:

```env
# Redis Configuration
REDIS_URL=redis://localhost:6379

# Email Configuration (Gmail)
MAIL_USER=your-email@gmail.com
MAIL_PASS=your-app-password

# Other required environment variables
FRONTEND_URL=http://localhost:3001
PORT=3000
# ... (your other environment variables)
```

### Getting Gmail App Password

1. Go to your Google Account settings
2. Enable 2-Step Verification
3. Go to App Passwords: https://myaccount.google.com/apppasswords
4. Generate a new app password for "Mail"
5. Use the generated 16-character password as `MAIL_PASS`

## Step 5: Start Your Server

### Development Mode
```bash
cd server
npm run dev
```

### Production Mode
```bash
cd server
npm start
```

## Verification

When the server starts, you should see:
- ✅ Redis connected
- 📧 Email queue worker started
- Server running at http://localhost:3000

## Testing Email Service

1. **Test Signup Email**: Create a new user account
2. **Test Task Created**: Create a new task
3. **Test Task Status Changed**: Update a task's status
4. **Test Task Deleted**: Delete a task

## Troubleshooting

### Redis Connection Issues

**Error: "Redis not connected"**
- Make sure Redis server is running: `redis-cli ping`
- Check `REDIS_URL` in your `.env` file
- Verify Redis is listening on port 6379

**Error: "Connection refused"**
- Start Redis server: `redis-server` or `brew services start redis`
- Check if another service is using port 6379

### Email Issues

**Error: "Nodemailer (Gmail) is not configured"**
- Verify `MAIL_USER` and `MAIL_PASS` are set in `.env`
- Make sure you're using an App Password, not your regular Gmail password
- Check that 2-Step Verification is enabled on your Google account

**Emails not sending**
- Check server logs for error messages
- Verify email credentials are correct
- Check Redis queue: `redis-cli LLEN email:queue` (should show queued emails)

### Check Email Queue Status

```bash
# Connect to Redis CLI
redis-cli

# Check queue length
LLEN email:queue

# View queued emails (first 10)
LRANGE email:queue 0 9
```

## Email Queue Features

- **Asynchronous Processing**: Emails are queued and processed in the background
- **Automatic Retry**: Failed emails are retried up to 3 times
- **Fallback**: If Redis is unavailable, emails are sent directly
- **Non-blocking**: API responses are not delayed by email sending

## Production Considerations

1. **Redis Persistence**: Configure Redis persistence for production
2. **Redis Monitoring**: Set up monitoring for Redis health
3. **Email Service**: Consider using a dedicated email service (SendGrid, AWS SES, etc.) for production
4. **Queue Monitoring**: Monitor email queue length and processing times
5. **Error Handling**: Set up alerts for failed emails

## Environment Variables Summary

```env
# Required for Email Service
REDIS_URL=redis://localhost:6379
MAIL_USER=your-email@gmail.com
MAIL_PASS=your-app-password

# Optional
MAIL_FROM="Jira Clone" <no-reply@jira-clone.com>
FRONTEND_URL=http://localhost:3001
```

