BEGIN;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

create or replace function clear_table_func()
returns trigger
language plpgsql as $$
declare
    curs cursor for (
        select *
        from orders
        where orders.table_no = old.table_no and order_status <> 'Paid'
    );
begin
    for satir in curs loop
        update orders set order_status = 'Paid' where order_id = satir.order_id;
    end loop;

    update reservations set reserv_status = 'Over'
    where table_no = old.table_no and reserv_date = current_date and reserv_status = 'Dining';

    return new;
end;
$$;

create or replace trigger clear_table_trig
after update of table_status on dining_table
for each row when (old.table_status = 'Occupied' and new.table_status = 'Available')
execute procedure clear_table_func();


create index idx_orders_date on orders(ordered_date);
create index idx_item_category on item(category);

CREATE SEQUENCE IF NOT EXISTS staff_id_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS item_id_seq START WITH 11 INCREMENT BY 1;
SELECT setval('item_id_seq', GREATEST(
    COALESCE((SELECT MAX(substring(rtrim(item_id) FROM 2)::INT) FROM item WHERE rtrim(item_id) ~ '^I[0-9]{4}$'), 0),
    10
));

CREATE OR REPLACE FUNCTION fn_rapor_gelir(p_tip TEXT DEFAULT 'daily', p_adet INT DEFAULT NULL)
RETURNS TABLE (etiket TEXT, siparis_sayisi BIGINT, toplam_gelir BIGINT)
LANGUAGE sql STABLE AS $$
    WITH cfg AS (
        SELECT
            CASE p_tip
                WHEN 'weekly'  THEN 'week'
                WHEN 'monthly' THEN 'month'
                WHEN 'yearly'  THEN 'year'
                ELSE 'day'
            END AS birim,
            COALESCE(p_adet, CASE p_tip
                WHEN 'weekly'  THEN 8
                WHEN 'monthly' THEN 12
                WHEN 'yearly'  THEN 5
                ELSE 7
            END) AS n
    ),
    seri AS (
        SELECT gs::DATE AS bas,
               (gs + ('1 ' || c.birim)::INTERVAL)::DATE AS bit,
               c.birim
        FROM cfg c,
        LATERAL generate_series(
            date_trunc(c.birim, CURRENT_DATE) - (GREATEST(c.n, 1) - 1) * ('1 ' || c.birim)::INTERVAL,
            date_trunc(c.birim, CURRENT_DATE),
            ('1 ' || c.birim)::INTERVAL
        ) AS gs
    )
    SELECT
        CASE s.birim
            WHEN 'week'  THEN to_char(s.bas, 'DD.MM') || '-' || to_char(s.bit - 1, 'DD.MM')
            WHEN 'month' THEN to_char(s.bas, 'YYYY-MM')
            WHEN 'year'  THEN to_char(s.bas, 'YYYY')
            ELSE to_char(s.bas, 'DD.MM')
        END AS etiket,
        COUNT(DISTINCT o.order_id)::BIGINT AS siparis_sayisi,
        COALESCE(SUM(oi.amount * oi.unit_price), 0)::BIGINT AS toplam_gelir
    FROM seri s
    LEFT JOIN orders o
        ON o.ordered_date >= s.bas AND o.ordered_date < s.bit AND o.order_status = 'Paid'
    LEFT JOIN order_item oi ON oi.order_id = o.order_id
    GROUP BY s.bas, s.bit, s.birim
    ORDER BY s.bas;
$$;

CREATE OR REPLACE FUNCTION fn_ayin_garsonu_ve_sefi(
    p_yil INT DEFAULT EXTRACT(YEAR FROM CURRENT_DATE)::INT,
    p_ay  INT DEFAULT EXTRACT(MONTH FROM CURRENT_DATE)::INT
)
RETURNS TABLE (duty VARCHAR, staff_id TEXT, fname VARCHAR, lname VARCHAR, username VARCHAR, siparis_sayisi BIGINT, toplam_ciro BIGINT)
LANGUAGE sql STABLE AS $$
    WITH perf AS (
        SELECT s.duty, rtrim(s.staff_id) AS sid, s.fname, s.lname, s.username,
               COUNT(DISTINCT o.order_id)::BIGINT AS siparis_sayisi,
               COALESCE(SUM(oi.amount * oi.unit_price), 0)::BIGINT AS toplam_ciro,
               ROW_NUMBER() OVER (
                   PARTITION BY s.duty
                   ORDER BY COUNT(DISTINCT o.order_id) DESC, COALESCE(SUM(oi.amount * oi.unit_price), 0) DESC
               ) AS sira
        FROM staff s
        JOIN orders o
          ON o.ordered_date >= make_date(p_yil, p_ay, 1)
         AND o.ordered_date < (make_date(p_yil, p_ay, 1) + INTERVAL '1 month')::DATE
         AND ((s.duty = 'Waiter' AND o.waiter_id = s.staff_id AND o.order_status = 'Paid')
           OR (s.duty = 'Cook'   AND o.cook_id = s.staff_id AND o.order_status IN ('Ready', 'Served', 'Paid')))
        LEFT JOIN order_item oi ON oi.order_id = o.order_id
        WHERE s.duty IN ('Waiter', 'Cook')
        GROUP BY s.duty, s.staff_id, s.fname, s.lname, s.username
    )
    SELECT p.duty, p.sid, p.fname, p.lname, p.username, p.siparis_sayisi, p.toplam_ciro
    FROM perf p WHERE p.sira = 1 ORDER BY p.duty DESC;
$$;

CREATE OR REPLACE FUNCTION fn_en_cok_satan_urunler(p_limit INT DEFAULT 10)
RETURNS TABLE (item_id TEXT, item_name VARCHAR, category VARCHAR, toplam_adet BIGINT, toplam_gelir BIGINT, mevcut_stok INT)
LANGUAGE sql STABLE AS $$
    SELECT rtrim(i.item_id), i.item_name, i.category,
           SUM(oi.amount)::BIGINT, SUM(oi.amount * oi.unit_price)::BIGINT, i.stock
    FROM item i
    JOIN order_item oi USING (item_id)
    JOIN orders o USING (order_id)
    WHERE o.order_status = 'Paid'
    GROUP BY i.item_id
    ORDER BY 4 DESC, 5 DESC
    LIMIT LEAST(GREATEST(p_limit, 1), 10);
$$;

CREATE OR REPLACE FUNCTION fn_staff_listele(p_duty VARCHAR DEFAULT NULL)
RETURNS TABLE (staff_id TEXT, fname VARCHAR, lname VARCHAR, username VARCHAR, phone VARCHAR, duty VARCHAR, salary INT)
LANGUAGE sql STABLE AS $$
    SELECT rtrim(staff_id), fname, lname, username, phone, duty, salary
    FROM staff
    WHERE p_duty IS NULL OR duty = p_duty
    ORDER BY duty, fname;
$$;

CREATE OR REPLACE FUNCTION fn_staff_ekle(
    p_fname VARCHAR, p_lname VARCHAR, p_username VARCHAR, p_password TEXT,
    p_phone VARCHAR, p_duty VARCHAR, p_salary INT DEFAULT 0, p_staff_id CHAR(5) DEFAULT NULL
)
RETURNS TABLE (staff_id TEXT, fname VARCHAR, lname VARCHAR, username VARCHAR, phone VARCHAR, duty VARCHAR, salary INT)
LANGUAGE sql AS $$
    INSERT INTO staff (staff_id, fname, lname, username, password_hash, phone, duty, salary)
    VALUES (
        COALESCE(NULLIF(btrim(p_staff_id), ''), 'S' || lpad(nextval('staff_id_seq')::TEXT, 4, '0')),
        p_fname, p_lname, p_username, crypt(p_password, gen_salt('bf', 10)), p_phone, p_duty, p_salary
    )
    RETURNING rtrim(staff_id), fname, lname, username, phone, duty, salary;
$$;

CREATE OR REPLACE FUNCTION fn_staff_guncelle(
    p_staff_id CHAR(5), p_fname VARCHAR DEFAULT NULL, p_lname VARCHAR DEFAULT NULL,
    p_username VARCHAR DEFAULT NULL, p_password TEXT DEFAULT NULL,
    p_phone VARCHAR DEFAULT NULL, p_duty VARCHAR DEFAULT NULL, p_salary INT DEFAULT NULL
)
RETURNS TABLE (staff_id TEXT, fname VARCHAR, lname VARCHAR, username VARCHAR, phone VARCHAR, duty VARCHAR, salary INT)
LANGUAGE sql AS $$
    UPDATE staff SET
        fname         = COALESCE(p_fname, fname),
        lname         = COALESCE(p_lname, lname),
        username      = COALESCE(p_username, username),
        password_hash = CASE WHEN COALESCE(btrim(p_password), '') <> '' THEN crypt(p_password, gen_salt('bf', 10)) ELSE password_hash END,
        phone         = COALESCE(p_phone, phone),
        duty          = COALESCE(p_duty, duty),
        salary        = COALESCE(p_salary, salary)
    WHERE staff_id = p_staff_id
    RETURNING rtrim(staff_id), fname, lname, username, phone, duty, salary;
$$;

CREATE OR REPLACE FUNCTION fn_staff_sil(p_staff_id CHAR(5))
RETURNS BOOLEAN LANGUAGE plpgsql AS $$
BEGIN
    IF (SELECT duty FROM staff WHERE staff_id = p_staff_id) = 'Manager'
       AND (SELECT COUNT(*) FROM staff WHERE duty = 'Manager') <= 1 THEN
        RAISE EXCEPTION 'Son Manager silinemez.';
    END IF;
    DELETE FROM staff WHERE staff_id = p_staff_id;
    RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION fn_staff_maas_guncelle(p_staff_id CHAR(5), p_yeni_maas INT)
RETURNS TABLE (staff_id TEXT, salary INT) LANGUAGE sql AS $$
    UPDATE staff SET salary = p_yeni_maas WHERE staff_id = p_staff_id
    RETURNING rtrim(staff_id), salary;
$$;

CREATE OR REPLACE FUNCTION fn_rol_maas_guncelle(p_duty VARCHAR, p_yeni_maas INT)
RETURNS INT LANGUAGE plpgsql AS $$
DECLARE v_say INT;
BEGIN
    UPDATE staff SET salary = p_yeni_maas WHERE duty = p_duty;
    GET DIAGNOSTICS v_say = ROW_COUNT;
    RETURN v_say;
END;
$$;

CREATE OR REPLACE FUNCTION fn_urun_ekle(
    p_item_name VARCHAR, p_category VARCHAR, p_unit_price INT, p_stock INT DEFAULT 0, p_item_id CHAR(5) DEFAULT NULL
)
RETURNS TABLE (item_id TEXT, item_name VARCHAR, category VARCHAR, unit_price INT, stock INT)
LANGUAGE sql AS $$
    INSERT INTO item (item_id, item_name, category, unit_price, stock)
    VALUES (
        COALESCE(NULLIF(btrim(p_item_id), ''), 'I' || lpad(nextval('item_id_seq')::TEXT, 4, '0')),
        p_item_name, p_category, p_unit_price, p_stock
    )
    RETURNING rtrim(item_id), item_name, category, unit_price, stock;
$$;

CREATE OR REPLACE FUNCTION fn_urun_guncelle(
    p_item_id CHAR(5), p_item_name VARCHAR DEFAULT NULL, p_category VARCHAR DEFAULT NULL,
    p_unit_price INT DEFAULT NULL, p_stock INT DEFAULT NULL
)
RETURNS TABLE (item_id TEXT, item_name VARCHAR, category VARCHAR, unit_price INT, stock INT)
LANGUAGE sql AS $$
    UPDATE item SET
        item_name  = COALESCE(p_item_name, item_name),
        category   = COALESCE(p_category, category),
        unit_price = COALESCE(p_unit_price, unit_price),
        stock      = COALESCE(p_stock, stock)
    WHERE item_id = p_item_id
    RETURNING rtrim(item_id), item_name, category, unit_price, stock;
$$;

CREATE OR REPLACE FUNCTION fn_urun_stok_guncelle(p_item_id CHAR(5), p_miktar INT, p_ekle_mi BOOLEAN DEFAULT FALSE)
RETURNS TABLE (item_id TEXT, item_name VARCHAR, stock INT) LANGUAGE sql AS $$
    UPDATE item SET stock = CASE WHEN p_ekle_mi THEN stock + p_miktar ELSE p_miktar END
    WHERE item_id = p_item_id
    RETURNING rtrim(item_id), item_name, stock;
$$;

CREATE OR REPLACE FUNCTION fn_urun_sil(p_item_id CHAR(5))
RETURNS BOOLEAN LANGUAGE sql AS $$
    DELETE FROM item WHERE item_id = p_item_id RETURNING TRUE;
$$;

CREATE OR REPLACE VIEW v_order_list AS
SELECT
    o.order_id,
    o.ordered_date,
    o.order_status,
    RTRIM(o.table_no) AS table_no,
    RTRIM(o.waiter_id) AS waiter_id,
    RTRIM(o.cook_id) AS cook_id,

    COALESCE(
        JSON_AGG(
            JSON_BUILD_OBJECT(
                'item_id', RTRIM(oi.item_id),
                'item_name', i.item_name,
                'amount', oi.amount,
                'unit_price', oi.unit_price
            )
            ORDER BY i.item_name
        ) FILTER (WHERE oi.order_id IS NOT NULL),
        '[]'::json
    ) AS items
FROM orders o
LEFT JOIN order_item oi ON oi.order_id = o.order_id LEFT JOIN item i ON i.item_id = oi.item_id
GROUP BY
    o.order_id,
    o.ordered_date,
    o.order_status,
    o.table_no,
    o.waiter_id,
    o.cook_id;


CREATE OR REPLACE FUNCTION fn_urun_satis_raporu(p_limit INT)
RETURNS TABLE (
    item_id TEXT,
    item_name TEXT,
    category VARCHAR,
    toplam_adet BIGINT,
    toplam_gelir NUMERIC,
    mevcut_stok INT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_urun RECORD;
BEGIN
    FOR v_urun IN
        SELECT
            RTRIM(i.item_id)::TEXT AS item_id,
            i.item_name::TEXT AS item_name,
            i.category::VARCHAR AS category,
            SUM(oi.amount)::BIGINT AS toplam_adet,
            SUM(oi.amount * oi.unit_price)::NUMERIC AS toplam_gelir,
            SUM(i.stock)::INT AS mevcut_stok
        FROM item i
        JOIN order_item oi ON oi.item_id = i.item_id
        JOIN orders o ON o.order_id = oi.order_id
        WHERE o.order_status = 'Paid'
        GROUP BY i.item_id, i.item_name, i.category
        HAVING SUM(oi.amount) >= 1
        ORDER BY toplam_adet DESC
        LIMIT p_limit
    LOOP
        item_id := v_urun.item_id;
        item_name := v_urun.item_name;
        category := v_urun.category;
        toplam_adet := v_urun.toplam_adet;
        toplam_gelir := v_urun.toplam_gelir;
        mevcut_stok := v_urun.mevcut_stok;

        RETURN NEXT;
    END LOOP;
END;
$$;

COMMIT;