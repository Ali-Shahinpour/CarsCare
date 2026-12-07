-- CarCare: plans, manual card-to-card payments, subscriptions, SMS OTP and SMS log.
-- Run once on the existing database (phpMyAdmin -> select DB -> Import). Tables use IF NOT EXISTS; if re-run, the CREATE INDEX line will report "Duplicate key name" — that is harmless.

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
