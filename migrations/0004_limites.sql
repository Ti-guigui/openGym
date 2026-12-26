-- Ti Guigui FIT: the day's counters behind the sign-up and AI coach limits (functions/lib/limits.js).
-- `key` never holds an IP address, only a hash of it with the date; `exp` is when the row can go.
CREATE TABLE limits (
  key TEXT PRIMARY KEY,
  n INTEGER NOT NULL,
  exp INTEGER NOT NULL
);
CREATE INDEX limits_exp ON limits(exp);
