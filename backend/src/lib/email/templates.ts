// Plain-HTML templates, rendered inline rather than referencing a Brevo
// template ID — the platform has no templates set up in Brevo yet. Every
// school shares the same markup; per-school branding is just interpolated
// text (schoolName), not a per-tenant template.
const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });

const layout = (schoolName: string, title: string, bodyHtml: string) => `
<!DOCTYPE html>
<html>
  <body style="margin:0;padding:0;background-color:#f4f5f7;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;">
            <tr>
              <td style="background:#111827;padding:20px 28px;">
                <span style="color:#ffffff;font-size:16px;font-weight:600;">${escapeHtml(schoolName)}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <h1 style="margin:0 0 16px;font-size:18px;color:#111827;">${escapeHtml(title)}</h1>
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:16px 28px;border-top:1px solid #e5e7eb;">
                <span style="font-size:12px;color:#9ca3af;">Sent by Sikshyastra on behalf of ${escapeHtml(schoolName)}.</span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`;

export const passwordResetEmailTemplate = (params: {
  schoolName: string;
  fullname: string;
  resetLink: string;
  expiresInMinutes: number;
}) => {
  const subject = `Reset your ${params.schoolName} password`;
  const html = layout(
    params.schoolName,
    "Reset your password",
    `
      <p style="margin:0 0 16px;font-size:14px;color:#374151;">Hi ${escapeHtml(params.fullname)},</p>
      <p style="margin:0 0 16px;font-size:14px;color:#374151;">
        We received a request to reset your password. Click the button below to choose a new one.
        This link expires in ${params.expiresInMinutes} minutes.
      </p>
      <p style="margin:0 0 24px;">
        <a href="${params.resetLink}" style="display:inline-block;background:#111827;color:#ffffff;text-decoration:none;padding:10px 20px;border-radius:6px;font-size:14px;">Reset password</a>
      </p>
      <p style="margin:0;font-size:12px;color:#9ca3af;">
        If you didn't request this, you can safely ignore this email — your password won't change.
      </p>
    `
  );
  return { subject, html };
};

export const credentialsIssuedEmailTemplate = (params: {
  schoolName: string;
  fullname: string;
  username: string;
  password: string;
}) => {
  const subject = `Your ${params.schoolName} login credentials`;
  const html = layout(
    params.schoolName,
    "Your login credentials",
    `
      <p style="margin:0 0 16px;font-size:14px;color:#374151;">Hi ${escapeHtml(params.fullname)},</p>
      <p style="margin:0 0 16px;font-size:14px;color:#374151;">
        Login credentials for ${escapeHtml(params.schoolName)}'s management system have been issued for you.
      </p>
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 16px;font-size:14px;color:#111827;">
        <tr><td style="padding:4px 0;color:#6b7280;">Username</td><td style="padding:4px 0 4px 12px;font-family:monospace;">${escapeHtml(params.username)}</td></tr>
        <tr><td style="padding:4px 0;color:#6b7280;">Password</td><td style="padding:4px 0 4px 12px;font-family:monospace;">${escapeHtml(params.password)}</td></tr>
      </table>
      <p style="margin:0;font-size:12px;color:#9ca3af;">
        Keep this email private. You can change your password any time after logging in.
      </p>
    `
  );
  return { subject, html };
};
