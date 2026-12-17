import nodemailer from "nodemailer";

function getTransporter() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD.replace(/\s/g, "") },
  });
}

export async function sendRestaurantWelcomeEmail({ owner, restaurant, password }) {
  const transporter = getTransporter();
  if (!transporter) return { sent: false, reason: "SMTP is not configured" };

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
  const loginUrl = `${appUrl}/login`;
  const menuUrl = `${appUrl}/r/${restaurant.slug}`;
  const softwareName = process.env.SOFTWARE_NAME || "Tably";
  const supportEmail = process.env.SUPPORT_EMAIL || process.env.SMTP_USER;
  const from = process.env.SMTP_FROM || `${softwareName} <${process.env.SMTP_USER}>`;

  await transporter.sendMail({
    from,
    to: owner.email,
    subject: `Welcome to ${softwareName} — ${restaurant.name} is ready`,
    text: `Welcome ${owner.name}!\n\nYour ${restaurant.name} restaurant workspace has been created.\n\nLogin: ${loginUrl}\nEmail: ${owner.email}\nPassword: ${password}\nMenu: ${menuUrl}\n\nFor support, contact ${supportEmail}.\n\nRegards,\n${softwareName} team`,
    html: `<!doctype html><html><body style="margin:0;background:#fffaf3;color:#202219;font-family:Arial,sans-serif"><div style="max-width:620px;margin:28px auto;padding:0 18px"><div style="background:#202219;color:#fff;padding:28px;border-radius:20px 20px 0 0"><div style="font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#ffad8f;font-weight:700">Welcome to ${softwareName}</div><h1 style="margin:10px 0 0;font-size:28px">Your restaurant workspace is ready</h1></div><div style="background:#fff;padding:28px;border:1px solid #eee5d7;border-top:0;border-radius:0 0 20px 20px"><p style="font-size:16px">Hi <strong>${owner.name}</strong>,</p><p>Your restaurant account for <strong>${restaurant.name}</strong> has been created by the platform team.</p><div style="background:#faf8f3;border:1px solid #eee5d7;border-radius:14px;padding:18px;margin:22px 0"><div style="font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#73746a;font-weight:700">Login credentials</div><p style="margin:12px 0 5px"><strong>Email:</strong> ${owner.email}</p><p style="margin:5px 0"><strong>Password:</strong> ${password}</p><a href="${loginUrl}" style="display:inline-block;margin-top:14px;background:#e9582a;color:#fff;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:700">Open dashboard</a></div><p><strong>Customer menu:</strong><br><a href="${menuUrl}" style="color:#e9582a">${menuUrl}</a></p><hr style="border:0;border-top:1px solid #eee5d7;margin:24px 0"><p style="font-size:13px;color:#73746a;line-height:1.6"><strong>${softwareName} support</strong><br>For help with your account, menu, orders or billing, contact <a href="mailto:${supportEmail}" style="color:#e9582a">${supportEmail}</a>.</p><p style="font-size:12px;color:#89877e">This is an automated welcome email from ${softwareName}.</p></div></div></body></html>`,
  });
  return { sent: true };
}

export async function sendStaffWelcomeEmail({ staff, password, restaurantName }) {
  const transporter = getTransporter();
  if (!transporter) return { sent: false, reason: "SMTP is not configured" };
  const softwareName = process.env.SOFTWARE_NAME || "Tably";
  const from = process.env.SMTP_FROM || `${softwareName} <${process.env.SMTP_USER}>`;
  const loginUrl = `${(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "")}/login`;
  await transporter.sendMail({
    from,
    to: staff.email,
    subject: `${softwareName} staff login details`,
    text: `Hello ${staff.name},\n\nYou have been added as ${staff.role} for ${restaurantName}.\nLogin: ${loginUrl}\nEmail: ${staff.email}\nPassword: ${password}`,
    html: `<p>Hello <strong>${staff.name}</strong>,</p><p>You have been added as <strong>${staff.role}</strong>.</p><p><strong>Login:</strong> <a href="${loginUrl}">${loginUrl}</a><br><strong>Email:</strong> ${staff.email}<br><strong>Password:</strong> ${password}</p><p>Please change this password after signing in.</p>`,
  });
  return { sent: true };
}

export async function sendPasswordOtpEmail({ user, otp }) {
  const transporter = getTransporter();
  if (!transporter) return { sent: false, reason: "SMTP is not configured" };
  const softwareName = process.env.SOFTWARE_NAME || "Tably";
  const supportEmail = process.env.SUPPORT_EMAIL || process.env.SMTP_USER;
  const from = process.env.SMTP_FROM || `${softwareName} <${process.env.SMTP_USER}>`;
  await transporter.sendMail({
    from,
    to: user.email,
    subject: `${softwareName} password reset code`,
    text: `Your password reset code is ${otp}. It expires in 5 minutes. If you did not request this, ignore this email. Support: ${supportEmail}`,
    html: `<!doctype html><html><body style="margin:0;background:#fffaf3;color:#202219;font-family:Arial,sans-serif"><div style="max-width:560px;margin:28px auto;padding:0 18px"><div style="background:#202219;color:#fff;padding:26px;border-radius:20px 20px 0 0"><div style="color:#ffad8f;font-size:13px;font-weight:700;letter-spacing:2px;text-transform:uppercase">${softwareName} security</div><h1 style="margin:10px 0 0;font-size:28px">Reset your password</h1></div><div style="background:#fff;padding:28px;border:1px solid #eee5d7;border-top:0;border-radius:0 0 20px 20px"><p>Hi <strong>${user.name}</strong>,</p><p>Use this verification code to reset your password:</p><div style="margin:24px 0;padding:18px;border:2px solid #e9582a;border-radius:14px;background:#fffaf3;text-align:center;font-size:34px;letter-spacing:10px;font-weight:800;color:#202219">${otp}</div><p style="font-weight:700;color:#e9582a">This code expires in 5 minutes.</p><p style="font-size:13px;color:#73746a">Never share this code with anyone. If you did not request a password reset, you can safely ignore this email.</p><hr style="border:0;border-top:1px solid #eee5d7;margin:24px 0"><p style="font-size:12px;color:#89877e">${softwareName} support: ${supportEmail}</p></div></div></body></html>`,
  });
  return { sent: true };
}
