
CREATE TABLE delivery_items (
    ref_no VARCHAR(15) PRIMARY KEY,
    delivery_request_ref_no VARCHAR(15) NOT NULL,
    external_product_ref_no VARCHAR(100),
    item_description VARCHAR(255) NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    weight NUMERIC(10,3),
    length NUMERIC(10,2),
    width NUMERIC(10,2),
    height NUMERIC(10,2),
    declared_value NUMERIC(12,2),
    special_instructions TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_delivery_items_request
        FOREIGN KEY (delivery_request_ref_no)
        REFERENCES delivery_requests(ref_no),

    CONSTRAINT chk_delivery_item_quantity
        CHECK (quantity > 0),

    CONSTRAINT chk_delivery_item_weight
        CHECK (weight IS NULL OR weight >= 0),

    CONSTRAINT chk_delivery_item_length
        CHECK (length IS NULL OR length >= 0),

    CONSTRAINT chk_delivery_item_width
        CHECK (width IS NULL OR width >= 0),

    CONSTRAINT chk_delivery_item_height
        CHECK (height IS NULL OR height >= 0),

    CONSTRAINT chk_delivery_item_declared_value
        CHECK (declared_value IS NULL OR declared_value >= 0)
);
