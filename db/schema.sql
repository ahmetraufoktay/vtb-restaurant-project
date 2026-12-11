DROP TABLE IF EXISTS users CASCADE;

CREATE TABLE users (
  user_id   SERIAL PRIMARY KEY,
  username  VARCHAR(30) UNIQUE NOT NULL,
  fname     VARCHAR(50) NOT NULL,
  lname     VARCHAR(50) NOT NULL,
  pass_hash TEXT NOT NULL,
  role      VARCHAR(10) NOT NULL CHECK (role IN ('admin', 'waiter', 'cook')),
  active    BOOLEAN NOT NULL DEFAULT TRUE
);

-- Password: 1234
INSERT INTO users (username, fname, lname, pass_hash, role)
VALUES ('rauf', 'Ahmet Rauf', 'OKTAY', '$2b$10$X.WyLtpjuQpSRHzhJ8zHWues4/4FbBeYtQwMnVEn2U16Vlf5d7MbC', 'admin')
