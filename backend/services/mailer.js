const nodemailer = require("nodemailer");

/**
 * SMTP transport (e.g. Brevo, SendGrid, Gmail app password, Mailtrap).
 * Without SMTP_HOST the mail is rendered to JSON and logged, so development
 * and CI never send real e-mail.
 */
let transporter;

const getTransporter = () => {
  if (transporter) return transporter;
  transporter = process.env.SMTP_HOST
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      })
    : nodemailer.createTransport({ jsonTransport: true });
  return transporter;
};

const sendMail = async ({ to, subject, html, text }) => {
  const info = await getTransporter().sendMail({
    from: process.env.MAIL_FROM || "SiarHub <no-reply@siarhub.app>",
    to,
    subject,
    html,
    text,
  });
  if (!process.env.SMTP_HOST && process.env.NODE_ENV !== "test") {
    console.log(`[mail:dev] to=${to} subject="${subject}"`);
  }
  return info;
};

module.exports = { sendMail };
