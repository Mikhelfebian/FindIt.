import type { UserAccount } from '../types/findit';

export const USERNAME_EMAIL_DOMAIN = 'findit.local';

export type SessionUser = UserAccount;

export function usernameToEmail(username: string): string {
  return `${username.trim().toLowerCase()}@${USERNAME_EMAIL_DOMAIN}`;
}

export function emailToUsername(email: string | undefined): string {
  if (!email) return '';
  return email.split('@')[0] ?? '';
}

export function toSessionUser(user: UserAccount): SessionUser {
  return user;
}
