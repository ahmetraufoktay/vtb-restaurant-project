-- items.sql
-- Menü ürünleri için örnek veri.
-- Tekrar çalıştırılabilir: var olan ürünler atlanır.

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
