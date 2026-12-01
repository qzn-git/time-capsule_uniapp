-- ============================================================
-- 0001_init.sql — 时光信笺 D1 schema
-- 对应原 CloudBase 5 个集合：users / letters / drafts / smsCodes / tips
-- 约定：嵌套对象与数组存 JSON TEXT；布尔存 INTEGER 0/1；时间存 ISO 字符串
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
  _id           TEXT PRIMARY KEY,
  account       TEXT NOT NULL DEFAULT '',
  passwordHash  TEXT NOT NULL DEFAULT '',
  passwordEnc   TEXT NOT NULL DEFAULT '',
  nickName      TEXT NOT NULL DEFAULT '',
  avatarUrl     TEXT NOT NULL DEFAULT '',
  phone         TEXT NOT NULL DEFAULT '',
  email         TEXT NOT NULL DEFAULT '',
  tcbUuid       TEXT,
  isAdmin       INTEGER NOT NULL DEFAULT 0,
  role          TEXT NOT NULL DEFAULT 'user',
  status        TEXT NOT NULL DEFAULT 'active',
  createdAt     TEXT,
  lastLoginAt   TEXT,
  lettersCount  INTEGER NOT NULL DEFAULT 0,
  draftsCount   INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_account ON users(account);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

CREATE TABLE IF NOT EXISTS letters (
  _id           TEXT PRIMARY KEY,
  userId        TEXT NOT NULL,
  title         TEXT NOT NULL DEFAULT '',
  content       TEXT NOT NULL DEFAULT '',
  recipient     TEXT,
  deliveryTime  TEXT,
  status        TEXT NOT NULL DEFAULT 'sealed',
  createdAt     TEXT,
  openedAt      TEXT,
  emailSent     INTEGER NOT NULL DEFAULT 0,
  emailSentAt   TEXT,
  templateId    TEXT NOT NULL DEFAULT 'classic',
  isPublic      INTEGER NOT NULL DEFAULT 0,
  isFeatured    INTEGER NOT NULL DEFAULT 0,
  replies       TEXT
);
CREATE INDEX IF NOT EXISTS idx_letters_user ON letters(userId);
CREATE INDEX IF NOT EXISTS idx_letters_due ON letters(status, deliveryTime);
CREATE INDEX IF NOT EXISTS idx_letters_featured ON letters(isFeatured, isPublic);
CREATE INDEX IF NOT EXISTS idx_letters_public ON letters(isPublic);

CREATE TABLE IF NOT EXISTS drafts (
  _id        TEXT PRIMARY KEY,
  userId     TEXT NOT NULL,
  title      TEXT NOT NULL DEFAULT '',
  content    TEXT NOT NULL DEFAULT '',
  recipient  TEXT,
  templateId TEXT NOT NULL DEFAULT 'classic',
  isPublic   INTEGER NOT NULL DEFAULT 0,
  savedAt    TEXT
);
CREATE INDEX IF NOT EXISTS idx_drafts_user ON drafts(userId);

CREATE TABLE IF NOT EXISTS smsCodes (
  phone    TEXT PRIMARY KEY,
  code     TEXT NOT NULL DEFAULT '',
  expireAt TEXT,
  sentAt   TEXT,
  date     TEXT,
  count    INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS tips (
  _id        TEXT PRIMARY KEY,
  userId     TEXT,
  nickName   TEXT,
  amount     REAL NOT NULL DEFAULT 0,
  message    TEXT NOT NULL DEFAULT '',
  anonymous  INTEGER NOT NULL DEFAULT 0,
  letterId   TEXT,
  platform   TEXT NOT NULL DEFAULT 'wechat',
  outTradeNo TEXT,
  tradeNo    TEXT,
  status     TEXT NOT NULL DEFAULT 'recorded',
  createdAt  TEXT,
  paidAt     TEXT,
  buyerId    TEXT,
  paidBy     TEXT,
  notifyIds  TEXT,
  refunds    TEXT
);
CREATE INDEX IF NOT EXISTS idx_tips_created ON tips(createdAt);
CREATE INDEX IF NOT EXISTS idx_tips_outtradeno ON tips(outTradeNo);
CREATE INDEX IF NOT EXISTS idx_tips_status ON tips(status);
