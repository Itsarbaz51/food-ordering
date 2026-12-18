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

export async function sendEmailVerificationEmail({ user, token }) {
  const transporter = getTransporter();
  if (!transporter) return { sent: false, reason: "SMTP is not configured" };
  const softwareName = process.env.SOFTWARE_NAME || "Tably";
  const from = process.env.SMTP_FROM || `${softwareName} <${process.env.SMTP_USER}>`;
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
  const verificationUrl = `${appUrl}/verify-email?token=${encodeURIComponent(token)}&email=${encodeURIComponent(user.email)}`;
  await transporter.sendMail({
    from,
    to: user.email,
    subject: `Verify your ${softwareName} account`,
    text: `Hi ${user.name},\n\nWelcome to ${softwareName}! Verify your email by opening this link: ${verificationUrl}\n\nThis verification link expires in 5 minutes.`,
    html: `<!doctype html><html><body style="margin:0;background:#fffaf3;color:#202219;font-family:Arial,sans-serif"><div style="max-width:560px;margin:28px auto;padding:0 18px"><div style="background:#202219;color:#fff;padding:28px;border-radius:20px 20px 0 0"><div style="color:#ffad8f;font-size:13px;font-weight:700;letter-spacing:2px;text-transform:uppercase">Welcome to ${softwareName}</div><h1 style="margin:10px 0 0;font-size:28px">One last step to get started</h1></div><div style="background:#fff;padding:28px;border:1px solid #eee5d7;border-top:0;border-radius:0 0 20px 20px"><p>Hi <strong>${user.name}</strong>,</p><p>Your restaurant workspace is almost ready. Verify your email to activate your account.</p><p style="margin:26px 0"><a href="${verificationUrl}" style="display:inline-block;background:#e9582a;color:#fff;text-decoration:none;padding:14px 22px;border-radius:12px;font-weight:700">Verify my email</a></p><p style="color:#e9582a;font-weight:700">This link expires in 5 minutes.</p><p style="font-size:13px;color:#73746a">If you did not create this account, you can safely ignore this email.</p><hr style="border:0;border-top:1px solid #eee5d7;margin:24px 0"><p style="font-size:12px;color:#89877e">${softwareName} · Simple tools for local restaurants and cafes.</p></div></div></body></html>`,
  });
  return { sent: true };
}

export async function sendLoginWarningEmail({ user, attempts, lockedUntil }) {
  const transporter = getTransporter();
  if (!transporter) return { sent: false, reason: "SMTP is not configured" };
  const softwareName = process.env.SOFTWARE_NAME || "Tably";
  const supportEmail = process.env.SUPPORT_EMAIL || process.env.SMTP_USER;
  const from = process.env.SMTP_FROM || `${softwareName} <${process.env.SMTP_USER}>`;
  await transporter.sendMail({
    from,
    to: user.email,
    subject: `${softwareName} security alert: multiple failed login attempts`,
    text: `Hi ${user.name},\n\nWe detected ${attempts} failed login attempts on your ${softwareName} account. Login is temporarily blocked until ${lockedUntil.toISOString()}. If this was not you, reset your password and contact ${supportEmail}.`,
    html: `<!doctype html><html><body style="margin:0;background:#fffaf3;color:#202219;font-family:Arial,sans-serif"><div style="max-width:560px;margin:28px auto;padding:0 18px"><div style="background:#202219;color:#fff;padding:28px;border-radius:20px 20px 0 0"><div style="color:#ffad8f;font-size:13px;font-weight:700;letter-spacing:2px;text-transform:uppercase">${softwareName} security</div><h1 style="margin:10px 0 0;font-size:28px">Login warning</h1></div><div style="background:#fff;padding:28px;border:1px solid #eee5d7;border-top:0;border-radius:0 0 20px 20px"><p>Hi <strong>${user.name}</strong>,</p><p>We detected <strong>${attempts} failed login attempts</strong> on your account.</p><div style="margin:22px 0;padding:16px;border:1px solid #f0d6a0;border-radius:14px;background:#fff2d9;color:#77551b;font-weight:700">For your protection, login is temporarily blocked for 30 seconds.</div><p>If this was not you, reset your password immediately and contact <a href="mailto:${supportEmail}" style="color:#e9582a">${supportEmail}</a>.</p><p style="font-size:13px;color:#73746a">The block ends at ${lockedUntil.toLocaleString()}.</p></div></div></body></html>`,
  });
  return { sent: true };
}

export async function sendSubscriptionExpiryReminderEmail({ owner, restaurant, subscription, daysLeft }) {
  const transporter = getTransporter();
  if (!transporter) return { sent: false, reason: "SMTP is not configured" };
  const softwareName = process.env.SOFTWARE_NAME || "Tably";
  const from = process.env.SMTP_FROM || `${softwareName} <${process.env.SMTP_USER}>`;
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
  const billingUrl = `${appUrl}/dashboard/subscription`;
  const expiry = new Date(subscription.endDate);
  const expiryText = expiry.toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Kolkata" });
  const subject = daysLeft > 0 ? `${softwareName}: subscription expires in ${daysLeft} day${daysLeft === 1 ? "" : "s"}` : `${softwareName}: subscription expires today`;
  const timing = daysLeft > 0 ? `Your subscription expires in <strong>${daysLeft} day${daysLeft === 1 ? "" : "s"}</strong>.` : "Your subscription expires <strong>today</strong>.";
  await transporter.sendMail({
    from, to: owner.email, subject,
    text: `Hi ${owner.name},\n\n${daysLeft > 0 ? `Your ${restaurant.name} subscription expires in ${daysLeft} day(s).` : `Your ${restaurant.name} subscription expires today.`}\nExpiry: ${expiryText}\nRenew here: ${billingUrl}`,
    html: `<!doctype html><html><body style="margin:0;background:#fffaf3;color:#202219;font-family:Arial,sans-serif"><div style="max-width:580px;margin:28px auto;padding:0 18px"><div style="background:#202219;color:#fff;padding:28px;border-radius:20px 20px 0 0"><div style="color:#ffad8f;font-size:13px;font-weight:700;letter-spacing:2px;text-transform:uppercase">${softwareName} billing</div><h1 style="margin:10px 0 0;font-size:28px">Subscription reminder</h1></div><div style="background:#fff;padding:28px;border:1px solid #eee5d7;border-top:0;border-radius:0 0 20px 20px"><p>Hi <strong>${owner.name}</strong>,</p><p>${timing}</p><div style="margin:22px 0;padding:18px;border:1px solid #f0d6a0;border-radius:14px;background:#fff2d9"><p style="margin:0;color:#77551b;font-weight:700">${restaurant.name}</p><p style="margin:8px 0 0;color:#77551b">Expires: <strong>${expiryText}</strong></p></div><p><a href="${billingUrl}" style="display:inline-block;background:#e9582a;color:#fff;text-decoration:none;padding:14px 22px;border-radius:12px;font-weight:700">Renew subscription</a></p><p style="font-size:13px;color:#73746a">Renew before expiry to keep your restaurant dashboard active.</p></div></div></body></html>`,
  });
  return { sent: true };
}
