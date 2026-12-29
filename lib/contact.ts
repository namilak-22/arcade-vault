export type ContactInput = {
  name: string;
  email: string;
  msg: string;
  website: string; // honeypot, debe llegar vacío
};

export type ContactResult = { ok: true } | { ok: false };

export const CONTACT_LIMITS = { name: 50, email: 254, msg: 2000 } as const;
