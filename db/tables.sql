-- tables.sql
-- Salon masaları için örnek veri.
-- Tekrar çalıştırılabilir: var olan masalar atlanır.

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
