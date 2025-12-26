const nodemailer = require("nodemailer");
const { renderEmailTemplate } = require("../emails/templateMap");
const { enqueueEmail } = require("./emailQueue");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
});

// Direct email sending (used by queue worker)
exports.sendMail = async ({ to, type, data }) => {
  const { subject, html } = renderEmailTemplate(type, data);

  await transporter.sendMail({
    from: '"Jira Clone" <no-reply@jira-clone.com>',
    to,
    subject,
    html,
  });
};

// Queue email for async processing (used by controllers)
exports.queueEmail = async ({ to, type, data }) => {
  return await enqueueEmail({ to, type, data });
};
