CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO staff VALUES (
    '11111',
    'admin',
    'admin',
    'admin',
    '$2b$10$ocVdYAptHAAONtyMZHeRt.F0PiPcVvSCcHED0vI4DbxudX.IqlIDG',
    '123 123 12 34',
    'Manager',
    1000000
);

INSERT INTO staff (staff_id, fname, lname, username, password_hash, phone, duty, salary)
VALUES (
    '22222',
    'Fikret',
    'de Garçonville',
    'garson1',
    crypt('başımlaberaber', gen_salt('bf', 10)),
    '555 123 45 67',
    'Waiter',
    25000
);
