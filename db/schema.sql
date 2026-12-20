create sequence order_id_seq
start with 1
increment by 1;

create table staff (
    staff_id char(5) primary key,
    fname varchar(20) not null,
    lname varchar(20),
    username varchar(20) not null unique,
    password_hash char(64) not null,
    phone varchar(15),
    duty varchar(10) not null check (duty in ('Waiter', 'Cook', 'Manager')),
    salary int default 0
);

create table item (
    item_id char(5) primary key,
    item_name varchar(30) not null,
    category varchar(20),
    unit_price int not null check (unit_price >= 0),
    stock int default 0 check (stock >= 0)
);

create table dining_table (
    table_no char(5) primary key,
    capacity int not null check (capacity > 0),
    table_status varchar(15) check (table_status in ('Available', 'Occupied'))
);

create table orders (
    order_id int primary key default nextval('order_id_seq'),
    ordered_date date not null,
    order_status varchar(15) not null check (order_status in ('Taken', 'Ready', 'Served', 'Paid')),
    table_no char(5) not null,
    waiter_id char(5) not null,
    cook_id char (5),

    foreign key (table_no) references dining_table,
    foreign key (waiter_id) references staff,
    foreign key (cook_id) references staff
);

create table order_item (
    order_id int,
    item_id char(5),
    amount int not null check (amount > 0),
    unit_price int not null check (unit_price >= 0),

    primary key (order_id, item_id),
    foreign key (order_id) references orders on delete cascade,
    foreign key (item_id) references item on delete restrict
);

create table reservations (
    table_no char(5),
    reserv_date date,
    start_time time not null,
    end_time time not null,
    people int not null check (people > 0),
    customer_name varchar(30) not null,
    customer_phone varchar(15),
    reserv_status varchar(15) not null check (reserv_status in ('Waiting', 'Dining', 'Over')),

    primary key (table_no, reserv_date, start_time),
    foreign key (table_no) references dining_table,
    check (end_time > start_time)
);

create index idx_orders_date on orders(ordered_date);
create index idx_item_category on item(category);