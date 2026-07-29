import nodemailer from "nodemailer";

// IMPORTANT: transporter is created INSIDE the function (not at module load time).
// If created at import time, process.env.EMAIL_USER/PASS may still be empty because
// ES module imports are hoisted and can run before dotenv.config() executes.
const getTransporter = () => {
  return nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

// Sends login credentials to a newly admitted (or password-reset) student.
// Never throws — email is a "nice to have", admission should not fail if this fails.
export const sendCredentialsEmail = async ({ to, name, phone, password }) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn("EMAIL_USER/EMAIL_PASS not set in .env — skipping email send");
    return { sent: false, reason: "Email not configured" };
  }
  if (!to) return { sent: false, reason: "No email provided" };

  try {
    const transporter = getTransporter();
    await transporter.sendMail({
      from: `"Library Manager" <${process.env.EMAIL_USER}>`,
      to,
      subject: "Your Library Login Details",
      html: `
        <p>Hi ${name},</p>
        <p>Your library account is ready. Use these details to log in:</p>
        <p>
          <strong>Phone:</strong> ${phone}<br/>
          <strong>Password:</strong> ${password}
        </p>
        <p>Please keep this safe. You can change it later if needed.</p>
      `,
    });
    return { sent: true };
  } catch (err) {
    console.error("Failed to send credentials email:", err.message);
    return { sent: false, reason: err.message };
  }
};