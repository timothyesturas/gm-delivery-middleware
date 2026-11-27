
CREATE TABLE delivery_quotations (
    ref_no VARCHAR(15) PRIMARY KEY,
    delivery_request_ref_no VARCHAR(15) NOT NULL,
    quotation_attempt_ref_no VARCHAR(15) NOT NULL,
    courier_configuration_ref_no VARCHAR(15) NOT NULL,
    service_code VARCHAR(20) NOT NULL,
    service_name VARCHAR(100) NOT NULL,
    external_service_code VARCHAR(100),
    external_ref_no VARCHAR(150),
    quoted_amount NUMERIC(12,2),
    currency_code VARCHAR(3) NOT NULL DEFAULT 'PHP',
    estimated_pickup_on TIMESTAMPTZ,
    estimated_delivery_on TIMESTAMPTZ,
    current_status VARCHAR(30) NOT NULL DEFAULT 'RECEIVED',
    valid_until TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_delivery_quotations_request
        FOREIGN KEY (delivery_request_ref_no)
        REFERENCES delivery_requests(ref_no),

    CONSTRAINT fk_delivery_quotations_attempt
        FOREIGN KEY (quotation_attempt_ref_no)
        REFERENCES delivery_quotation_attempts(ref_no),

    CONSTRAINT fk_delivery_quotations_configuration
        FOREIGN KEY (courier_configuration_ref_no)
        REFERENCES courier_configurations(ref_no),

    CONSTRAINT chk_delivery_quotation_service_code
        CHECK (service_code IN ('STANDARD', 'EXPRESS', 'SAME_DAY')),

    CONSTRAINT chk_delivery_quotation_amount
        CHECK (quoted_amount IS NULL OR quoted_amount >= 0),

    CONSTRAINT chk_delivery_quotation_status
        CHECK (
            current_status IN (
                'RECEIVED',
                'SELECTED',
                'REJECTED',
                'EXPIRED',
                'FAILED'
            )
        ),

    CONSTRAINT chk_delivery_quotation_estimated_dates
        CHECK (
            estimated_pickup_on IS NULL
            OR estimated_delivery_on IS NULL
            OR estimated_delivery_on >= estimated_pickup_on
        )
);

CREATE INDEX idx_delivery_quotations_request_service
    ON delivery_quotations (delivery_request_ref_no, service_code);

CREATE INDEX idx_delivery_quotations_attempt
    ON delivery_quotations (quotation_attempt_ref_no);
