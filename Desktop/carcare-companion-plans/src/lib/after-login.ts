/** مسیری که کاربر قبل از ورود می‌خواست ببیند (مثلاً لینک پیامک /inspection-centers) */
const KEY = "carscare_after_login";

export function rememberAfterLogin(path: string) {
  try {
    if (path && path.startsWith("/") && !path.startsWith("/login")) sessionStorage.setItem(KEY, path);
  } catch {
    /* storage unavailable */
  }
}

// چند فراخوانی پشت سر هم (فرم ورود + effect نشست) باید یک مقصد را برگردانند
let last: { path: string; at: number } | null = null;

export function takeAfterLogin(fallback = "/dashboard"): string {
  if (last && Date.now() - last.at < 5000) return last.path;
  let path = fallback;
  try {
    const p = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    if (p && p.startsWith("/")) path = p;
  } catch {
    /* storage unavailable */
  }
  last = { path, at: Date.now() };
  return path;
}
