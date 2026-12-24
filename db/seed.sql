BEGIN;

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
    '33333',
    'John',
    'Delivers',
    'waiter',
    crypt('waiter', gen_salt('bf', 10)),
    '555 123 45 67',
    'Waiter',
    50000
);

INSERT INTO item (item_id, item_name, category, unit_price, stock) VALUES
    ('I0001', 'Mercimek Çorbası',   'Başlangıç', 120, 30),
    ('I0002', 'Humus',              'Başlangıç', 140, 12),
    ('I0003', 'Acılı Kanat',        'Ana Yemek', 320, 40),
    ('I0004', 'Barbekü Kanat',      'Ana Yemek', 340, 25),
    ('I0005', 'Izgara Köfte',       'Ana Yemek', 300,  3),
    ('I0006', 'Patates Kızartması', 'Yan Ürün',   90, 50),
    ('I0007', 'Ayran',              'İçecek',     40, 60),
    ('I0008', 'Kola',               'İçecek',     60, 48),
    ('I0009', 'Limonata',           'İçecek',     70,  0),
    ('I0010', 'Künefe',             'Tatlı',     180,  8)
ON CONFLICT (item_id) DO NOTHING;

INSERT INTO dining_table (table_no, capacity, table_status) VALUES
    ('1',  2, 'Available'),
    ('2',  4, 'Available'),
    ('3',  4, 'Available'),
    ('4',  4, 'Available'),
    ('5',  4, 'Available'),
    ('6',  4, 'Available'),
    ('7',  6, 'Available'),
    ('8',  4, 'Available'),
    ('9',  2, 'Available'),
    ('10', 8, 'Available')
ON CONFLICT (table_no) DO NOTHING;

INSERT INTO orders (order_id, ordered_date, order_status, table_no, waiter_id, cook_id) VALUES
    (1, CURRENT_DATE, 'Served', '2', '22222', NULL),
    (2, CURRENT_DATE, 'Taken',  '2', '22222', NULL),
    (3, CURRENT_DATE, 'Ready',  '5', '22222', NULL)
ON CONFLICT (order_id) DO NOTHING;

INSERT INTO order_item (order_id, item_id, amount, unit_price) VALUES
    (1, 'I0003', 2, 300),
    (1, 'I0007', 2,  40),
    (2, 'I0010', 1, 180),
    (3, 'I0004', 3, 340),
    (3, 'I0006', 2,  90)
ON CONFLICT (order_id, item_id) DO NOTHING;

SELECT setval('order_id_seq', (SELECT max(order_id) FROM orders));

UPDATE dining_table
SET table_status = 'Occupied'
WHERE table_no IN (SELECT table_no FROM orders WHERE order_status <> 'Paid');

COMMIT;