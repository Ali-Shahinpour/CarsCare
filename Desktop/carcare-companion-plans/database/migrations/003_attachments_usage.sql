-- 003: پیوست مدارک (عکس بیمه‌نامه / معاینه فنی) و پیامک موعد سرویس
-- نکته: API این ستون‌ها را در اولین استفاده خودکار می‌سازد. اگر کاربر دیتابیس مجوز ALTER ندارد،
-- این فایل را در phpMyAdmin اجرا کنید. (اگر ستونی از قبل وجود داشت، فقط همان خط را رد کنید.)
-- برای MariaDB می‌توانید بعد از ADD COLUMN عبارت IF NOT EXISTS را اضافه کنید.

ALTER TABLE profiles ADD COLUMN avatar_path VARCHAR(255) NULL;
ALTER TABLE maintenance_reminders ADD COLUMN attachment_path VARCHAR(255) NULL;
ALTER TABLE maintenance_reminders ADD COLUMN sms_sent_at DATETIME NULL;
