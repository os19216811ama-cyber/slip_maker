import pg from 'pg'

const { Pool } = pg

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

export async function initializeDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGSERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'staff')),
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE SEQUENCE IF NOT EXISTS slip_serial_seq START WITH 1;

    CREATE TABLE IF NOT EXISTS slips (
      id BIGSERIAL PRIMARY KEY,
      serial_no BIGINT NOT NULL UNIQUE DEFAULT nextval('slip_serial_seq'),
      resident_name TEXT NOT NULL,
      flat_number TEXT NOT NULL,
      maintenance_month DATE NOT NULL,
      amount NUMERIC(12, 2),
      items JSONB NOT NULL,
      created_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `)
}
