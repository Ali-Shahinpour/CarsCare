-- 004: فروشگاه (فروشندگان و محصولات). API این جدول‌ها را خودکار می‌سازد؛ در صورت نبود مجوز CREATE دستی اجرا شود.
CREATE TABLE IF NOT EXISTS seller_shops (
  user_id CHAR(36) NOT NULL,
  shop_name VARCHAR(120) NOT NULL,
  category VARCHAR(30) NOT NULL DEFAULT 'other',
  description VARCHAR(400) NULL,
  website_url VARCHAR(500) NULL,
  instagram VARCHAR(60) NULL,
  phone VARCHAR(20) NULL,
  city VARCHAR(60) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  PRIMARY KEY (user_id),
  KEY idx_shop_active (is_active, category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS seller_products (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  title VARCHAR(150) NOT NULL,
  url VARCHAR(500) NOT NULL,
  price BIGINT NULL,
  category VARCHAR(30) NOT NULL DEFAULT 'other',
  image_path VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  KEY idx_prod_user (user_id),
  KEY idx_prod_active (is_active, category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
