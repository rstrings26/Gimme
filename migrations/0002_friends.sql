-- Friends on Gimme, chat between them, and whether a card has been opened.
ALTER TABLE users ADD COLUMN invite TEXT;      -- long random code in the person's friend link
ALTER TABLE debts ADD COLUMN friend TEXT;      -- the friend's own account, once they have connected
ALTER TABLE debts ADD COLUMN seen INTEGER;     -- when the friend opened the latest card
CREATE UNIQUE INDEX users_invite ON users (invite);
CREATE INDEX debts_friend ON debts (friend);

CREATE TABLE friends (owner TEXT NOT NULL, friend TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (owner, friend)); -- one row each way
CREATE TABLE blocks (owner TEXT NOT NULL, other TEXT NOT NULL, PRIMARY KEY (owner, other)); -- removed people cannot add themselves back

CREATE TABLE msgs (
  id TEXT PRIMARY KEY,
  pair TEXT NOT NULL,             -- both people's ids, always in the same order
  a TEXT NOT NULL,                -- from
  b TEXT NOT NULL,                -- to
  kind TEXT NOT NULL,             -- text, card, said, time, dispute, got
  body TEXT NOT NULL,
  debt TEXT,
  created INTEGER NOT NULL,
  read INTEGER
);
CREATE INDEX msgs_pair ON msgs (pair, created);
CREATE INDEX msgs_unread ON msgs (b, read);
CREATE INDEX msgs_debt ON msgs (debt);
