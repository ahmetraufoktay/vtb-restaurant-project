-- orders.sql
-- Açık siparişler için örnek veri.
-- Önce users.sql, tables.sql ve items.sql çalıştırılmış olmalı
-- (garson 22222, masa 2 ve 5, ürünler).
-- Tekrar çalıştırılabilir: var olan kayıtlar atlanır.
-- Not: stoklar items.sql'de bu siparişler düşülmüş haliyle verildi,
-- burada stoktan ayrıca düşülmez.

BEGIN;

INSERT INTO orders (order_id, ordered_date, order_status, table_no, waiter_id, cook_id) VALUES
    (1, CURRENT_DATE, 'Served', '2', '22222', NULL),
    (2, CURRENT_DATE, 'Taken',  '2', '22222', NULL),
    (3, CURRENT_DATE, 'Ready',  '5', '22222', NULL)
ON CONFLICT (order_id) DO NOTHING;

-- unit_price: satış anındaki fiyatın kopyası.
-- Sipariş 1'deki Acılı Kanat 300 ₺'den satıldı; güncel fiyatı 320 ₺.
INSERT INTO order_item (order_id, item_id, amount, unit_price) VALUES
    (1, 'I0003', 2, 300),
    (1, 'I0007', 2,  40),
    (2, 'I0010', 1, 180),
    (3, 'I0004', 3, 340),
    (3, 'I0006', 2,  90)
ON CONFLICT (order_id, item_id) DO NOTHING;

-- order_id elle verildi: sıradaki yeni sipariş 4'ten devam etsin
SELECT setval('order_id_seq', (SELECT max(order_id) FROM orders));

-- Açık siparişi olan masalar dolu
UPDATE dining_table
SET table_status = 'Occupied'
WHERE table_no IN (SELECT table_no FROM orders WHERE order_status <> 'Paid');

COMMIT;
