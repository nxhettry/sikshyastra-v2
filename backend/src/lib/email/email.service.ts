import prisma from "../prisma";
import { getCurrentSchoolId } from "../tenant-context";
import { logServerError } from "../error-logger";
import { EmailProvider } from "./email-provider";
import { BrevoEmailProvider } from "./brevo-provider";
import { credentialsIssuedEmailTemplate, passwordResetEmailTemplate } from "./templates";

// Sends are synchronous/awaited, not queued — see the architecture notes
// this was built against: auth email is low-volume and latency-sensitive
// (a user is waiting for it), so a DB outbox + poller would only add
// latency for no benefit. Every send, success or failure, is recorded to
// EmailLog for auditability. Must run inside an active tenant context
// (runWithSchool) — the EmailLog write relies on the Prisma tenant-scoping
// extension to stamp schoolId automatically.
class EmailService {
  constructor(private readonly provider: EmailProvider) {}

  isConfigured(): boolean {
    return this.provider.isConfigured();
  }

  private async sendAndLog(params: {
    category: string;
    to: { email: string; name: string };
    subject: string;
    htmlContent: string;
  }): Promise<boolean> {
    try {
      const result = await this.provider.send({
        to: { email: params.to.email, name: params.to.name },
        subject: params.subject,
        htmlContent: params.htmlContent,
        tags: [params.category],
      });

      await prisma.emailLog.create({
        data: {
          schoolId: getCurrentSchoolId(),
          toEmail: params.to.email,
          subject: params.subject,
          category: params.category,
          status: "sent",
          providerMessageId: result.providerMessageId,
        },
      });

      return true;
    } catch (error) {
      logServerError("email.send", error, { category: params.category, to: params.to.email });

      await prisma.emailLog
        .create({
          data: {
            schoolId: getCurrentSchoolId(),
            toEmail: params.to.email,
            subject: params.subject,
            category: params.category,
            status: "failed",
            errorMessage: error instanceof Error ? error.message : "Unknown error",
          },
        })
        .catch((logError) => logServerError("email.log_failure", logError));

      return false;
    }
  }

  async sendPasswordResetEmail(params: {
    to: string;
    fullname: string;
    schoolName: string;
    resetLink: string;
    expiresInMinutes: number;
  }): Promise<boolean> {
    const { subject, html } = passwordResetEmailTemplate(params);
    return this.sendAndLog({
      category: "auth.password_reset",
      to: { email: params.to, name: params.fullname },
      subject,
      htmlContent: html,
    });
  }

  async sendCredentialsIssuedEmail(params: {
    to: string;
    fullname: string;
    schoolName: string;
    username: string;
    password: string;
  }): Promise<boolean> {
    const { subject, html } = credentialsIssuedEmailTemplate(params);
    return this.sendAndLog({
      category: "auth.credentials_issued",
      to: { email: params.to, name: params.fullname },
      subject,
      htmlContent: html,
    });
  }
}

export const emailService = new EmailService(new BrevoEmailProvider());
