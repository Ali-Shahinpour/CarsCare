/** Maps backend auth errors to friendly Persian messages. */
export function persianAuthError(message: string | undefined | null): string {
  const m = (message ?? "").toLowerCase();

  if (m.includes("invalid login credentials")) return "ایمیل یا رمز عبور نادرست است.";
  if (m.includes("email not confirmed"))
    return "ایمیل شما هنوز تأیید نشده است. لطفاً صندوق ایمیل خود را بررسی کنید.";
  if (m.includes("user already registered") || m.includes("already been registered"))
    return "این ایمیل قبلاً ثبت‌نام شده است. وارد شوید یا رمز عبور را بازیابی کنید.";
  if (m.includes("password should be at least")) return "رمز عبور باید حداقل ۶ کاراکتر باشد.";
  if (m.includes("should be different from the old password"))
    return "رمز عبور جدید باید با رمز قبلی متفاوت باشد.";
  if (m.includes("unable to validate email address") || m.includes("invalid email"))
    return "قالب ایمیل وارد شده صحیح نیست.";
  if (m.includes("for security purposes") || m.includes("rate limit") || m.includes("too many"))
    return "تعداد درخواست‌ها زیاد است. لطفاً کمی بعد دوباره تلاش کنید.";
  if (m.includes("weak password") || m.includes("pwned"))
    return "این رمز عبور امن نیست. رمز قوی‌تری انتخاب کنید.";
  if (m.includes("auth session missing") || m.includes("invalid claim") || m.includes("jwt"))
    return "نشست شما منقضی شده است. لطفاً دوباره وارد شوید.";
  if (m.includes("failed to fetch") || m.includes("network"))
    return "خطا در ارتباط با سرور. اتصال اینترنت خود را بررسی کنید.";
  if (m.includes("token has expired") || m.includes("invalid or has expired"))
    return "این لینک منقضی شده است. لطفاً دوباره درخواست بازیابی رمز عبور بدهید.";

  return message ? "خطایی رخ داد: " + message : "خطای ناشناخته‌ای رخ داد. لطفاً دوباره تلاش کنید.";
}

/** Maps database errors to friendly Persian messages. */
export function persianDbError(message: string | undefined | null): string {
  const m = (message ?? "").toLowerCase();
  if (m.includes("row-level security") || m.includes("permission denied"))
    return "شما به این اطلاعات دسترسی ندارید.";
  if (m.includes("duplicate key")) return "این مورد قبلاً ثبت شده است.";
  if (m.includes("violates foreign key")) return "خودروی انتخاب‌شده معتبر نیست.";
  if (m.includes("failed to fetch") || m.includes("network"))
    return "خطا در ارتباط با سرور. اتصال اینترنت خود را بررسی کنید.";
  return message ? "خطا در ذخیره اطلاعات: " + message : "خطای ناشناخته‌ای رخ داد.";
}
