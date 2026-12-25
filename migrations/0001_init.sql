-- Digital punch card. All timestamps are Unix epoch milliseconds.

CREATE TABLE customers (
  id             TEXT PRIMARY KEY,
  phone          TEXT NOT NULL UNIQUE,        -- 9725XXXXXXXX
  name           TEXT,
  punches        INTEGER NOT NULL DEFAULT 0,  -- may exceed 9; redeem subtracts 9
  redeemed_total INTEGER NOT NULL DEFAULT 0,
  qr_token       TEXT NOT NULL UNIQUE,        -- in the personal QR; rotatable
  short_code     TEXT NOT NULL UNIQUE,        -- typed at the register when scanning fails
  created_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL
);

CREATE TABLE staff (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  role       TEXT NOT NULL CHECK (role IN ('owner', 'staff')),
  pin_hash   TEXT NOT NULL UNIQUE,            -- HMAC-SHA256(PIN_PEPPER, pin)
  active     INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,                -- SHA-256 of the cookie value
  kind       TEXT NOT NULL CHECK (kind IN ('customer', 'staff')),
  subject_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_sessions_subject ON sessions (kind, subject_id);

CREATE TABLE otp_codes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  phone      TEXT NOT NULL,
  code_hash  TEXT NOT NULL,                   -- HMAC-SHA256(OTP_PEPPER, phone:code)
  ip         TEXT,
  attempts   INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL,
  used_at    INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_otp_phone ON otp_codes (phone, created_at);
CREATE INDEX idx_otp_ip ON otp_codes (ip, created_at);
CREATE INDEX idx_otp_created ON otp_codes (created_at);

CREATE TABLE events (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id     TEXT,                       -- NULL after the customer deletes their card
  staff_id        TEXT NOT NULL,
  type            TEXT NOT NULL CHECK (type IN ('punch', 'redeem', 'undo')),
  amount          INTEGER NOT NULL DEFAULT 0,
  undoes_event_id INTEGER,
  undone          INTEGER NOT NULL DEFAULT 0,
  created_at      INTEGER NOT NULL
);
CREATE INDEX idx_events_customer ON events (customer_id, id);
CREATE INDEX idx_events_created ON events (created_at);

-- Observability for the paid SMS API (one row per send attempt). No message bodies, no full numbers.
CREATE TABLE sms_log (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  purpose         TEXT NOT NULL CHECK (purpose IN ('otp', 'alert', 'low_balance')),
  phone_last4     TEXT,
  ok              INTEGER NOT NULL,
  provider_status INTEGER,
  latency_ms      INTEGER,
  segments        INTEGER,
  est_cost_ils    REAL,
  request_id      TEXT,
  created_at      INTEGER NOT NULL
);
CREATE INDEX idx_sms_created ON sms_log (purpose, created_at);

CREATE TABLE login_attempts (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  ip         TEXT NOT NULL,
  ok         INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_login_ip ON login_attempts (ip, created_at);

CREATE TABLE kv (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
