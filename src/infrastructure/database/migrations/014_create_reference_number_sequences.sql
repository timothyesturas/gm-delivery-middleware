
CREATE TABLE reference_number_sequences (
    prefix VARCHAR(2) NOT NULL,
    sequence_date DATE NOT NULL,
    last_number INTEGER NOT NULL DEFAULT 0,

    created_on TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_on TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_reference_number_sequences
        PRIMARY KEY (prefix, sequence_date),

    CONSTRAINT chk_reference_number_sequences_prefix
        CHECK (prefix ~ '^[A-Z]{2}$'),

    CONSTRAINT chk_reference_number_sequences_last_number
        CHECK (last_number BETWEEN 0 AND 99999)
);
