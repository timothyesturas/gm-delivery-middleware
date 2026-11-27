
import { Pool } from "pg";
import { database } from "../../config/database.js";
import { ReferenceNumberGenerator } from "../../domain/interfaces/reference-number-generator.interface.js"


interface ReferenceSequenceRow {
  last_number: number;
  sequence_date: string;
}

export class PostgresReferenceNumberGenerator
  implements ReferenceNumberGenerator
{
  constructor(private readonly db: Pool = database) {}

  async generate(prefix: string): Promise<string> {
    if (!/^[A-Z]{2}$/.test(prefix)) {
      throw new Error(
        "Reference number prefix must contain exactly two uppercase letters."
      );
    }

    const result = await this.db.query<ReferenceSequenceRow>(
      `
        INSERT INTO reference_number_sequences (
          prefix,
          sequence_date,
          last_number
        )
        VALUES ($1, CURRENT_DATE, 1)

        ON CONFLICT (prefix, sequence_date)
        DO UPDATE SET
          last_number = reference_number_sequences.last_number + 1,
          updated_on = CURRENT_TIMESTAMP
        WHERE reference_number_sequences.last_number < 99999

        RETURNING
          last_number,
          TO_CHAR(sequence_date, 'YYYYMMDD') AS sequence_date
      `,
      [prefix]
    );

    if (result.rows.length === 0) {
      throw new Error(
        `Reference number sequence exhausted for prefix ${prefix}.`
      );
    }

    const row = result.rows[0];

    return `${prefix}${row.sequence_date}${String(row.last_number).padStart(5, "0")}`;
  }
}
