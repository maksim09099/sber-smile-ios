/* База данных Сбер Улыбки: SQLite, встроенная в Node.js (node:sqlite), файл server/data/smilepay.db.
 * Что храним: аккаунты, коды входа, сессии с IP, оплаты с решением антифрода, прогресс,
 * подписки на пуши, отправленные уведомления, журнал действий.
 * Чего не храним: фото и видео лица. От биометрии остаются только отметка и время. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const SCHEMA = [
  // 1 — начальная схема
  `CREATE TABLE users (
     id TEXT PRIMARY KEY,
     phone TEXT NOT NULL UNIQUE,            -- +7XXXXXXXXXX
     name TEXT,
     created_at INTEGER NOT NULL,
     last_login_at INTEGER,
     last_ip TEXT,
     biometrics_at INTEGER,                 -- когда пройдена биометрия (4 поворота головы)
     biometrics_method TEXT,
     notify_geo INTEGER NOT NULL DEFAULT 0, -- согласие на уведомления «вы рядом»
     state_json TEXT,                       -- настройки и прогресс мини-приложения (без оплат)
     state_updated_at INTEGER
   );
   CREATE TABLE otp_codes (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     phone TEXT NOT NULL,
     code_hash TEXT NOT NULL,
     created_at INTEGER NOT NULL,
     expires_at INTEGER NOT NULL,
     attempts INTEGER NOT NULL DEFAULT 0,
     used_at INTEGER,
     ip TEXT
   );
   CREATE INDEX otp_phone ON otp_codes(phone, created_at);
   CREATE TABLE sessions (
     id TEXT PRIMARY KEY,
     token_hash TEXT NOT NULL UNIQUE,
     user_id TEXT NOT NULL REFERENCES users(id),
     device_id TEXT,
     ip TEXT,
     user_agent TEXT,
     created_at INTEGER NOT NULL,
     last_seen_at INTEGER NOT NULL,
     expires_at INTEGER NOT NULL,
     revoked_at INTEGER
   );
   CREATE INDEX sessions_user ON sessions(user_id);
   CREATE TABLE payments (
     user_id TEXT NOT NULL REFERENCES users(id),
     id TEXT NOT NULL,
     ts INTEGER NOT NULL,
     day INTEGER NOT NULL,
     amount INTEGER NOT NULL,
     terminal_id TEXT NOT NULL,
     partner TEXT NOT NULL,
     category TEXT NOT NULL,
     kind TEXT,
     lat REAL, lon REAL,
     member TEXT NOT NULL DEFAULT 'me',
     card TEXT,
     counted TEXT NOT NULL,                  -- full | streak | none — решение антифрода на сервере
     rule TEXT NOT NULL,
     reason TEXT,
     refunded INTEGER NOT NULL DEFAULT 0,
     received_at INTEGER NOT NULL,
     ip TEXT,
     PRIMARY KEY (user_id, id)
   );
   CREATE INDEX payments_user_ts ON payments(user_id, ts);
   CREATE TABLE push_subscriptions (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id TEXT NOT NULL REFERENCES users(id),
     endpoint TEXT NOT NULL UNIQUE,
     p256dh TEXT NOT NULL,
     auth TEXT NOT NULL,
     created_at INTEGER NOT NULL,
     last_ok_at INTEGER,
     failures INTEGER NOT NULL DEFAULT 0
   );
   CREATE TABLE notifications (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id TEXT NOT NULL REFERENCES users(id),
     kind TEXT NOT NULL,                     -- geo_museum | geo_partner | system
     poi_id TEXT,
     title TEXT NOT NULL,
     body TEXT NOT NULL,
     url TEXT,
     created_at INTEGER NOT NULL,
     via_stream INTEGER NOT NULL DEFAULT 0,  -- доставлено в открытое приложение
     via_push INTEGER NOT NULL DEFAULT 0,    -- доставлено web push
     read_at INTEGER
   );
   CREATE INDEX notifications_user ON notifications(user_id, created_at);
   CREATE TABLE geo_last (
     user_id TEXT PRIMARY KEY REFERENCES users(id),
     lat REAL NOT NULL, lon REAL NOT NULL,
     ts INTEGER NOT NULL
   );
   CREATE TABLE audit_log (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     ts INTEGER NOT NULL,
     action TEXT NOT NULL,
     user_id TEXT,
     ip TEXT,
     user_agent TEXT,
     details TEXT
   );
   CREATE INDEX audit_ts ON audit_log(ts);`,
  // 2 — рейтинг города: демо-соперники и город пользователя
  `ALTER TABLE users ADD COLUMN is_demo INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE users ADD COLUMN city TEXT NOT NULL DEFAULT 'Якутск';
   CREATE INDEX payments_ts ON payments(ts);`,
  // 3 — админ-панель: тестовые оплаты отделены от настоящих, начисления, нативные пуши, настройки уведомлений
  `ALTER TABLE payments ADD COLUMN source TEXT NOT NULL DEFAULT 'sandbox';   -- sandbox — тестовый терминал; bank — настоящий (нужен API банка)
   ALTER TABLE payments ADD COLUMN cashback INTEGER NOT NULL DEFAULT 0;       -- ₽, считает сервер
   ALTER TABLE payments ADD COLUMN cashback_rate REAL NOT NULL DEFAULT 0;
   ALTER TABLE users ADD COLUMN day_offset INTEGER NOT NULL DEFAULT 0;        -- сдвиг «сегодня» для показа (только из админки)
   ALTER TABLE users ADD COLUMN notify_prefs TEXT;
   CREATE TABLE grants (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id TEXT NOT NULL REFERENCES users(id),
     kind TEXT NOT NULL,                      -- xp | cashback | freeze | task | rating
     key TEXT,                                -- для task: coffee, transport, weekly…
     day INTEGER NOT NULL,
     amount INTEGER NOT NULL,
     title TEXT NOT NULL,
     source TEXT NOT NULL DEFAULT 'admin',    -- admin | prize
     created_at INTEGER NOT NULL
   );
   CREATE INDEX grants_user ON grants(user_id, created_at);
   CREATE UNIQUE INDEX grants_once ON grants(user_id, kind, key, day) WHERE key IS NOT NULL;
   CREATE TABLE native_tokens (
     token TEXT PRIMARY KEY,
     user_id TEXT NOT NULL REFERENCES users(id),
     platform TEXT NOT NULL,                  -- ios | android
     created_at INTEGER NOT NULL,
     last_ok_at INTEGER,
     failures INTEGER NOT NULL DEFAULT 0
   );
   CREATE INDEX native_user ON native_tokens(user_id);`,
  // 4 — метрики для админки и Grafana: заходы по дням (DAU/MAU) и отдельные демо-данные метрик
  `CREATE TABLE activity (
     user_id TEXT NOT NULL,
     day INTEGER NOT NULL,                    -- календарный день Якутска
     ts INTEGER NOT NULL,                     -- первый заход за день
     PRIMARY KEY (user_id, day)
   );
   CREATE INDEX activity_day ON activity(day);
   -- Заходы, которые были до этой версии: входы из журнала и последние визиты сессий.
   INSERT OR IGNORE INTO activity (user_id, day, ts)
     SELECT user_id, (ts + 32400000) / 86400000, MIN(ts) FROM audit_log
     WHERE action IN ('login', 'account_created', 'login_smile', 'biometrics_enrolled') AND user_id IN (SELECT id FROM users WHERE is_demo = 0)
     GROUP BY user_id, (ts + 32400000) / 86400000;
   INSERT OR IGNORE INTO activity (user_id, day, ts)
     SELECT user_id, (last_seen_at + 32400000) / 86400000, last_seen_at FROM sessions WHERE user_id IN (SELECT id FROM users WHERE is_demo = 0);
   -- Демо-данные метрик: заполняются и стираются кнопкой в админке. Приложение и рейтинг их не видят.
   CREATE TABLE demo_users (id TEXT PRIMARY KEY, created_at INTEGER NOT NULL, biometrics_at INTEGER);
   CREATE TABLE demo_activity (user_id TEXT NOT NULL, day INTEGER NOT NULL, PRIMARY KEY (user_id, day));
   CREATE TABLE demo_payments (
     user_id TEXT NOT NULL,
     ts INTEGER NOT NULL,
     amount INTEGER NOT NULL,
     partner TEXT NOT NULL,
     category TEXT NOT NULL,
     counted TEXT NOT NULL,
     refunded INTEGER NOT NULL DEFAULT 0,
     cashback INTEGER NOT NULL DEFAULT 0
   );
   CREATE INDEX demo_payments_ts ON demo_payments(ts);`
];

function open(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');
  db.exec('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)');
  const row = db.prepare("SELECT value FROM meta WHERE key = 'schema'").get();
  let version = row ? Number(row.value) : 0;
  while (version < SCHEMA.length) {
    db.exec('BEGIN');
    try {
      db.exec(SCHEMA[version]);
      version++;
      db.prepare("INSERT INTO meta (key, value) VALUES ('schema', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(String(version));
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }
  return db;
}

module.exports = { open };
