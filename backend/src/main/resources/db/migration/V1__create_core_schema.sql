CREATE TABLE app_user (
    user_id BIGSERIAL PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(180) NOT NULL,
    phone VARCHAR(25) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL CHECK (role IN ('CUSTOMER', 'RESTAURANT_ADMIN', 'DELIVERY_PARTNER')),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ux_app_user_email UNIQUE (email)
);

CREATE TABLE food_category (
    category_id BIGSERIAL PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(500),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE food_item (
    food_item_id BIGSERIAL PRIMARY KEY,
    category_id BIGINT NOT NULL REFERENCES food_category(category_id),
    item_name VARCHAR(140) NOT NULL,
    description VARCHAR(1000),
    price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
    stock_quantity INTEGER NOT NULL CHECK (stock_quantity >= 0),
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE food_order (
    order_id BIGSERIAL PRIMARY KEY,
    customer_id BIGINT NOT NULL REFERENCES app_user(user_id),
    delivery_partner_id BIGINT REFERENCES app_user(user_id),
    delivery_address TEXT NOT NULL,
    order_date TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    order_status VARCHAR(32) NOT NULL CHECK (order_status IN ('PENDING_PAYMENT','PLACED','CONFIRMED','PREPARING','READY_FOR_PICKUP','DISPATCHED','DELIVERED','CANCELLED')),
    total_amount NUMERIC(10,2) NOT NULL CHECK (total_amount >= 0)
);

CREATE TABLE order_item (
    order_id BIGINT NOT NULL REFERENCES food_order(order_id),
    food_item_id BIGINT NOT NULL REFERENCES food_item(food_item_id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0),
    PRIMARY KEY (order_id, food_item_id)
);

CREATE TABLE payment_attempt (
    payment_id BIGSERIAL PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES food_order(order_id),
    amount NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
    payment_method VARCHAR(30) NOT NULL,
    transaction_reference VARCHAR(160),
    gateway_transaction_id VARCHAR(160) UNIQUE,
    status VARCHAR(20) NOT NULL CHECK (status IN ('INITIATED','SUCCESS','FAILED')),
    payment_date TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    idempotency_key VARCHAR(100) UNIQUE
);

CREATE INDEX ix_food_item_category_active_available ON food_item(category_id, active, is_available);
CREATE INDEX ix_food_order_customer_date ON food_order(customer_id, order_date DESC);
CREATE INDEX ix_food_order_status_date ON food_order(order_status, order_date);
CREATE INDEX ix_food_order_partner_status ON food_order(delivery_partner_id, order_status);
CREATE INDEX ix_payment_attempt_order_date ON payment_attempt(order_id, payment_date DESC);
CREATE UNIQUE INDEX ux_payment_attempt_one_success_per_order ON payment_attempt(order_id) WHERE status = 'SUCCESS';
