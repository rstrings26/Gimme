CREATE TABLE users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  lang TEXT NOT NULL,
  pay TEXT NOT NULL DEFAULT '{}',   -- payment details the person typed in, shown to friends on their links
  created INTEGER NOT NULL
);
CREATE TABLE sessions (token TEXT PRIMARY KEY, owner TEXT NOT NULL, created INTEGER NOT NULL);
CREATE INDEX sessions_owner ON sessions (owner);
-- Opens the same account on another phone.
CREATE TABLE codes (code TEXT PRIMARY KEY, owner TEXT NOT NULL, expires INTEGER NOT NULL);

CREATE TABLE bills (id TEXT PRIMARY KEY, owner TEXT NOT NULL, what TEXT NOT NULL, total INTEGER NOT NULL, created INTEGER NOT NULL);
CREATE INDEX bills_owner ON bills (owner);

CREATE TABLE debts (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  bill TEXT,
  link TEXT NOT NULL UNIQUE,        -- long random code in the friend's link
  name TEXT NOT NULL,
  what TEXT NOT NULL,
  amt INTEGER NOT NULL CHECK (amt > 0),
  got INTEGER NOT NULL DEFAULT 0 CHECK (got >= 0 AND got <= amt),
  was INTEGER NOT NULL DEFAULT 0,   -- what had been paid before "Got it", so a wrong tap can be undone
  since INTEGER NOT NULL,
  st TEXT NOT NULL DEFAULT 'wait',  -- wait, said, time, dispute, paid
  until TEXT,                       -- date the friend asked for
  note TEXT,                        -- what the friend says is wrong
  card TEXT,                        -- mood, language and words of the card
  sent INTEGER,                     -- last time the card was sent
  acts INTEGER NOT NULL DEFAULT 0,  -- how many times the friend has answered
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL
);
CREATE INDEX debts_owner ON debts (owner, created);

-- A part payment carries a one-time id, so pressing twice counts once.
CREATE TABLE ops (id TEXT PRIMARY KEY, created INTEGER NOT NULL);
CREATE TABLE subs (endpoint TEXT PRIMARY KEY, owner TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL);
CREATE INDEX subs_owner ON subs (owner);
CREATE TABLE usage (key TEXT PRIMARY KEY, n INTEGER NOT NULL); -- daily voice limits
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
