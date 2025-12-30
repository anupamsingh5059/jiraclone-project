const nodemailer = require("nodemailer");
const { renderEmailTemplate } = require("../emails/renderTemplate");
const { enqueueEmail } = require("../../queue/emailQueue");

let transporter = null;

const getTransporter = () => {
  if (transporter) {
    return transporter;
  }

  if (!process.env.SMTP_URL) {
    throw new Error('SMTP_URL environment variable is required (e.g., smtp://user:pass@host:port)');
  }

  transporter = nodemailer.createTransport(process.env.SMTP_URL);
  return transporter;
};

exports.sendMail = async ({ to, type, data }) => {
  const { subject, html } = await renderEmailTemplate(type, data);
  
  const mailFrom = process.env.MAIL_FROM;
  
  console.log(`[Email Service] Sending email from ${mailFrom} to ${to} (type: ${type})`);
  
  if (!mailFrom) {
    throw new Error('MAIL_FROM environment variable is not set');
  }

  try {
    const emailTransporter = getTransporter();
    
    const result = await emailTransporter.sendMail({
      from: mailFrom,
      to,
      subject,
      html,
    });
    
    console.log(`[Email Service] ✅ Email sent successfully to ${to}`);
    return result;
  } catch (error) {
    console.error(`[Email Service] Failed to send email to ${to}:`, error.message);
    throw error;
  }
};

exports.queueEmail = async ({ to, type, data }) => {
  return await enqueueEmail({ to, type, data });
};

