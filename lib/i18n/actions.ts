'use server';
import { cookies } from 'next/headers';
import { isLocale, LOCALE_COOKIE } from './core';
/** Preference only: grants no access and contains no form, identity or financial data. */
export async function changeLanguage(value: string) {
  if (!isLocale(value)) return false;
  (await cookies()).set(LOCALE_COOKIE, value, { path: '/', maxAge: 31536000, sameSite: 'lax', httpOnly: true, secure: process.env.NODE_ENV === 'production' });
  return true;
}
