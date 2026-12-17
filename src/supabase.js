import { createClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();
export const studentDomain = (import.meta.env.VITE_STUDENT_EMAIL_DOMAIN || '').trim().toLowerCase();
// Never put a secret/service-role key in browser code.
export const configured = !!url && key.startsWith('sb_publishable_') && /^[a-z0-9.-]+\.[a-z]{2,}$/.test(studentDomain);
export const supabase = configured ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null;
export const redirectUrl = () => new URL(import.meta.env.BASE_URL, window.location.origin).href;
export function unwrap(result) {
  if (result.error) throw result.error;
  return result.data;
}
export function validEmail(value) {
  const email = value.trim().toLowerCase();
  return !!studentDomain && /^[^@\s]+@[^@\s]+$/.test(email) && email.endsWith('@' + studentDomain);
}
