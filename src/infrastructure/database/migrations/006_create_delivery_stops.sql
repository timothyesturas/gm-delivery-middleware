
CREATE TABLE delivery_stops (
    ref_no VARCHAR(15) PRIMARY KEY,
    delivery_request_ref_no VARCHAR(15) NOT NULL,
    stop_type VARCHAR(20) NOT NULL,
    stop_sequence INTEGER NOT NULL,
    contact_name VARCHAR(150),
    contact_phone VARCHAR(30),
    address_line VARCHAR(500) NOT NULL,
    city VARCHAR(100),
    province VARCHAR(100),
    postal_code VARCHAR(20),
    country_code VARCHAR(2),
    latitude NUMERIC(10,7),
    longitude NUMERIC(10,7),
    special_instructions TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_delivery_stops_request
        FOREIGN KEY (delivery_request_ref_no)
        REFERENCES delivery_requests(ref_no),

    CONSTRAINT chk_delivery_stop_type
        CHECK (stop_type IN ('PICKUP', 'DROPOFF')),

    CONSTRAINT chk_delivery_stop_sequence
        CHECK (stop_sequence > 0),

    CONSTRAINT uq_delivery_stop_sequence
        UNIQUE (delivery_request_ref_no, stop_sequence),

    CONSTRAINT chk_delivery_stop_latitude
        CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),

    CONSTRAINT chk_delivery_stop_longitude
        CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180)
);
