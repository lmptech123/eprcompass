const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
const defaultSiteUrl = process.env.NODE_ENV === 'production'
  ? 'https://eprcompass-nu.vercel.app'
  : 'http://localhost:3000';

export const AUTH_SITE_URL = configuredSiteUrl || defaultSiteUrl;

export const AUTH_CALLBACK_URL = `${AUTH_SITE_URL}/auth/complete`;
