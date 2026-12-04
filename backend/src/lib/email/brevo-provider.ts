import { EmailProvider, SendEmailParams, SendEmailResult } from "./email-provider";

const BREVO_SEND_ENDPOINT = "https://api.brevo.com/v3/smtp/email";

// Single platform-level Brevo account for every tenant — see the sender
// domain decision in email.service.ts for why schools don't get their own
// Brevo account or API key.
export class BrevoEmailProvider implements EmailProvider {
  isConfigured(): boolean {
    return Boolean(process.env.BREVO_API_KEY) && Boolean(process.env.EMAIL_FROM_ADDRESS);
  }

  async send(params: SendEmailParams): Promise<SendEmailResult> {
    const apiKey = process.env.BREVO_API_KEY;
    const fromEmail = process.env.EMAIL_FROM_ADDRESS;
    const fromName = process.env.EMAIL_FROM_NAME || "Sikshyastra";

    if (!apiKey) throw new Error("BREVO_API_KEY is not set");
    if (!fromEmail) throw new Error("EMAIL_FROM_ADDRESS is not set");

    const response = await fetch(BREVO_SEND_ENDPOINT, {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { email: fromEmail, name: fromName },
        to: [{ email: params.to.email, name: params.to.name }],
        subject: params.subject,
        htmlContent: params.htmlContent,
        tags: params.tags,
      }),
    });

    const body = (await response.json().catch(() => null)) as
      | { messageId?: string; message?: string }
      | null;

    if (!response.ok) {
      throw new Error(
        `Brevo send failed (${response.status}): ${body?.message || "Unknown error"}`
      );
    }

    return { providerMessageId: body?.messageId ?? null };
  }
}
