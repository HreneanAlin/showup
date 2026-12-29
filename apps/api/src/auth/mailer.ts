import type { ApiConfig } from '../config.js';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface Mailer {
  send(message: EmailMessage): Promise<void>;
}

/** Development only: prints messages, sign-in codes and links included, to the terminal. */
export const consoleMailer: Mailer = {
  async send({ to, subject, text }) {
    console.info(
      `\n--- Development email ---\nTo: ${to}\nSubject: ${subject}\n\n${text}\n-------------------------\n`,
    );
  },
};

/**
 * The mailer for this environment, or `null` when none can deliver. Production has no email
 * provider yet and must never print credentials, so member sign-in is unavailable there.
 */
export function createMailer(config: ApiConfig): Mailer | null {
  return config.NODE_ENV === 'production' ? null : consoleMailer;
}
