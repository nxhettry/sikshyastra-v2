// Provider-agnostic contract for sending a single transactional email.
// email.service.ts depends on this, never on a specific vendor SDK, so
// swapping providers later (or adding a second one) touches this directory
// only — no call site outside backend/src/lib/email needs to change.
export interface EmailRecipient {
  email: string;
  name?: string;
}

export interface SendEmailParams {
  to: EmailRecipient;
  subject: string;
  htmlContent: string;
  tags?: string[];
}

export interface SendEmailResult {
  providerMessageId: string | null;
}

export interface EmailProvider {
  send(params: SendEmailParams): Promise<SendEmailResult>;
  // Cheap sync check — lets a caller distinguish "not configured" from a
  // delivery failure without attempting (and logging) a send.
  isConfigured(): boolean;
}
