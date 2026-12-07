-- Create/select the target MySQL database in cPanel/phpMyAdmin before importing this file.

CREATE TABLE users (
  id CHAR(36) NOT NULL,
  email VARCHAR(320) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  email_verified_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id), UNIQUE KEY users_email_uq (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE profiles (
  id CHAR(36) NOT NULL,
  email VARCHAR(320) NOT NULL,
  full_name VARCHAR(120) NULL,
  phone VARCHAR(30) NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'user',
  avatar_path VARCHAR(255) NULL,
  city VARCHAR(60) NULL,
  area VARCHAR(120) NULL,
  lat DECIMAL(8,5) NULL,
  lng DECIMAL(8,5) NULL,
  marketing_sms TINYINT(1) NOT NULL DEFAULT 1,
  last_carwash_sms_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id), CONSTRAINT profiles_user_fk FOREIGN KEY (id) REFERENCES users(id) ON DELETE CASCADE,
  KEY profiles_email_idx (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE sessions (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id), UNIQUE KEY sessions_token_uq (token_hash), KEY sessions_user_idx (user_id), KEY sessions_expiry_idx (expires_at),
  CONSTRAINT sessions_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE password_reset_tokens (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id), UNIQUE KEY reset_token_uq (token_hash), KEY reset_user_idx (user_id), KEY reset_expiry_idx (expires_at),
  CONSTRAINT reset_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE vehicles (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  brand VARCHAR(100) NOT NULL,
  model VARCHAR(100) NOT NULL,
  year INT NULL,
  plate_number VARCHAR(30) NULL,
  current_mileage INT NOT NULL DEFAULT 0,
  purchase_date DATE NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id), KEY vehicles_user_id_idx (user_id), KEY vehicles_created_idx (created_at),
  CONSTRAINT vehicles_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE maintenance_records (
  id CHAR(36) NOT NULL,
  vehicle_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  service_type VARCHAR(100) NOT NULL,
  title VARCHAR(150) NOT NULL,
  description TEXT NULL,
  service_date DATE NOT NULL,
  mileage INT NULL,
  cost DECIMAL(14,2) NULL,
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id), KEY maintenance_user_id_idx (user_id), KEY maintenance_vehicle_id_idx (vehicle_id), KEY maintenance_service_date_idx (service_date),
  CONSTRAINT maintenance_vehicle_fk FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
  CONSTRAINT maintenance_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE maintenance_reminders (
  id CHAR(36) NOT NULL,
  vehicle_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  title VARCHAR(150) NOT NULL,
  description TEXT NULL,
  reminder_type VARCHAR(20) NOT NULL DEFAULT 'date',
  target_date DATE NULL,
  target_mileage INT NULL,
  completed TINYINT(1) NOT NULL DEFAULT 0,
  attachment_path VARCHAR(255) NULL,
  sms_sent_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id), KEY reminders_user_id_idx (user_id), KEY reminders_vehicle_id_idx (vehicle_id), KEY reminders_target_date_idx (target_date), KEY reminders_completed_idx (completed),
  CONSTRAINT reminders_vehicle_fk FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
  CONSTRAINT reminders_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Optional maintenance for expired sessions/tokens. Run daily via cPanel Cron if desired:
-- DELETE FROM sessions WHERE expires_at < UTC_TIMESTAMP();
-- DELETE FROM password_reset_tokens WHERE expires_at < UTC_TIMESTAMP();

-- ===== Plans & payments (same as migrations/002_plans_payments_sms.sql) =====

CREATE TABLE IF NOT EXISTS payment_orders (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  plan_id VARCHAR(30) NOT NULL,
  months TINYINT UNSIGNED NOT NULL,
  amount BIGINT UNSIGNED NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending_payment', -- pending_payment | submitted | approved | rejected | cancelled
  tracking_code VARCHAR(64) NULL,
  card_last4 CHAR(4) NULL,
  payer_name VARCHAR(120) NULL,
  paid_at VARCHAR(40) NULL,
  submitted_at DATETIME NULL,
  reviewed_at DATETIME NULL,
  reviewed_by CHAR(36) NULL,
  admin_note VARCHAR(500) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id), KEY orders_user_idx (user_id), KEY orders_status_idx (status, submitted_at),
  CONSTRAINT orders_months_chk CHECK (months IN (1,3,6,12)),
  CONSTRAINT orders_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subscriptions (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  plan_id VARCHAR(30) NOT NULL,
  months TINYINT UNSIGNED NOT NULL,
  order_id CHAR(36) NULL,
  starts_at DATETIME NOT NULL,
  expires_at DATETIME NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active', -- active | expired | replaced
  activated_by CHAR(36) NULL,
  renewal_notified_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id), KEY subs_user_active_idx (user_id, status, expires_at), UNIQUE KEY subs_order_uq (order_id),
  CONSTRAINT subs_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT subs_order_fk FOREIGN KEY (order_id) REFERENCES payment_orders(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS otp_codes (
  id CHAR(36) NOT NULL,
  phone VARCHAR(15) NOT NULL,
  user_id CHAR(36) NULL,
  code_hash VARCHAR(255) NOT NULL,
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  expires_at DATETIME NOT NULL,
  consumed_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id), KEY otp_phone_idx (phone, created_at),
  CONSTRAINT otp_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sms_log (
  id CHAR(36) NOT NULL,
  recipient_masked VARCHAR(20) NOT NULL,
  purpose VARCHAR(40) NOT NULL,
  success TINYINT(1) NOT NULL,
  provider_status VARCHAR(60) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id), KEY sms_created_idx (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Phone index used by SMS login.
CREATE INDEX profiles_phone_idx ON profiles (phone);

-- Make yourself admin (replace the email):
-- UPDATE profiles SET role='admin' WHERE email='YOUR_EMAIL@example.com';
