CREATE ROLE vtb_app WITH LOGIN PASSWORD 'vtb_proje' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;

BEGIN;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_roles WHERE rolname = 'manager_role'
    ) THEN
        CREATE ROLE manager_role NOLOGIN;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_roles WHERE rolname = 'waiter_role'
    ) THEN
        CREATE ROLE waiter_role NOLOGIN;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_roles WHERE rolname = 'cook_role'
    ) THEN
        CREATE ROLE cook_role NOLOGIN;
    END IF;
END
$$;

GRANT manager_role, waiter_role, cook_role TO vtb_app;

GRANT CONNECT ON DATABASE tableflow TO vtb_app;

GRANT USAGE ON SCHEMA public TO vtb_app, manager_role, waiter_role, cook_role;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO manager_role;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO manager_role;

GRANT SELECT ON dining_table, item, reservations, orders, order_item TO waiter_role;

GRANT INSERT, DELETE ON reservations TO waiter_role;

GRANT UPDATE (reserv_status) ON reservations TO waiter_role;

GRANT INSERT ON orders, order_item TO waiter_role;

GRANT SELECT, UPDATE, DELETE ON order_item TO waiter_role;

GRANT UPDATE (order_status) ON orders TO waiter_role;

GRANT UPDATE (table_status) ON dining_table TO waiter_role;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO waiter_role;

GRANT SELECT ON dining_table, item, orders, order_item TO cook_role;

GRANT UPDATE (order_status, cook_id) ON orders TO cook_role;

GRANT SELECT ON staff TO vtb_app;

GRANT SELECT ON v_order_list TO manager_role, waiter_role, cook_role;

REVOKE ALL ON FUNCTION fn_urun_satis_raporu(INT) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION fn_urun_satis_raporu(INT) TO manager_role;

CREATE OR REPLACE FUNCTION fn_order_occupies_table()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE dining_table
    SET table_status = 'Occupied'
    WHERE table_no = NEW.table_no AND table_status = 'Available';

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_order_occupies_table
ON orders;

CREATE TRIGGER trg_order_occupies_table
AFTER INSERT ON orders
FOR EACH ROW
EXECUTE FUNCTION fn_order_occupies_table();

GRANT UPDATE (table_status) ON dining_table TO waiter_role;

GRANT UPDATE (stock) ON item TO waiter_role;

GRANT DELETE ON orders TO waiter_role;

COMMIT;