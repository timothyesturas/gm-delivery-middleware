
CREATE TABLE delivery_quotation_attempts (
    ref_no VARCHAR(15) PRIMARY KEY,
    delivery_request_ref_no VARCHAR(15) NOT NULL,
    courier_configuration_ref_no VARCHAR(15) NOT NULL,
    current_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    requested_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_on TIMESTAMPTZ,
    duration_ms INTEGER,
    error_code VARCHAR(100),
    error_message TEXT,
    raw_response JSONB,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_delivery_quotation_attempts_request
        FOREIGN KEY (delivery_request_ref_no)
        REFERENCES delivery_requests(ref_no),

    CONSTRAINT fk_delivery_quotation_attempts_configuration
        FOREIGN KEY (courier_configuration_ref_no)
        REFERENCES courier_configurations(ref_no),

    CONSTRAINT chk_delivery_quotation_attempt_status
        CHECK (
            current_status IN (
                'PENDING',
                'SUCCESS',
                'NO_SERVICES',
                'FAILED',
                'TIMEOUT'
            )
        ),

    CONSTRAINT chk_delivery_quotation_attempt_duration
        CHECK (duration_ms IS NULL OR duration_ms >= 0),

    CONSTRAINT chk_delivery_quotation_attempt_dates
        CHECK (completed_on IS NULL OR completed_on >= requested_on)
);

CREATE INDEX idx_delivery_quotation_attempts_request
    ON delivery_quotation_attempts (delivery_request_ref_no);

CREATE INDEX idx_delivery_quotation_attempts_configuration
    ON delivery_quotation_attempts (courier_configuration_ref_no);
