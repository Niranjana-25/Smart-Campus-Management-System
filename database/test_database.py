"""Database connectivity and schema validation tests for smart_campus."""

import os
import sys
import mysql.connector
from mysql.connector import Error


REQUIRED_TABLES = {
    "users",
    "resources",
    "bookings",
    "maintenance",
    "maintenance_updates",
}


def get_connection():
    """Create a MySQL connection using environment variables."""
    required_vars = ["DB_HOST", "DB_USER", "DB_PASSWORD"]
    missing = [v for v in required_vars if not os.environ.get(v)]
    if missing:
        raise RuntimeError(
            f"Missing required environment variables: {', '.join(missing)}"
        )

    return mysql.connector.connect(
        host=os.environ["DB_HOST"],
        port=int(os.environ.get("DB_PORT", "3306")),
        user=os.environ["DB_USER"],
        password=os.environ["DB_PASSWORD"],
        database=os.environ.get("DB_NAME", "smart_campus"),
        charset="utf8mb4",
        use_unicode=True,
    )


def run_tests():
    conn = None
    try:
        conn = get_connection()
        cursor = conn.cursor()
        print("[PASS] Connected to MySQL.")

        # 1. Verify database existence
        cursor.execute("SELECT DATABASE()")
        db_name = cursor.fetchone()[0]
        assert db_name == os.environ.get("DB_NAME", "smart_campus"), (
            f"Unexpected database: {db_name}"
        )
        print(f"[PASS] Database '{db_name}' is active.")

        # 2. Verify all five tables exist
        cursor.execute("SHOW TABLES")
        existing_tables = {row[0] for row in cursor.fetchall()}
        missing_tables = REQUIRED_TABLES - existing_tables
        assert not missing_tables, f"Missing tables: {missing_tables}"
        print("[PASS] All five required tables exist.")

        # 3. Verify sample records can be retrieved
        for table in sorted(REQUIRED_TABLES):
            cursor.execute(f"SELECT COUNT(*) FROM {table}")
            count = cursor.fetchone()[0]
            assert count > 0, f"Table '{table}' has no seed records."
        print("[PASS] Sample records retrieved from all tables.")

        # 4. Verify foreign key relationships work (JOIN query)
        cursor.execute(
            """
            SELECT b.id, u.name, r.facility_name
            FROM bookings b
            JOIN users u ON u.id = b.user_id
            JOIN resources r ON r.id = b.resource_id
            LIMIT 1
            """
        )
        assert cursor.fetchone() is not None, "Expected joined booking record."
        print("[PASS] Foreign key relationships verified.")

        # 5. Verify duplicate user email is rejected
        try:
            cursor.execute(
                """
                INSERT INTO users (name, email, password_hash, role)
                VALUES ('Duplicate User', 'asha.kumar@example.test', 'hash', 'Student')
                """
            )
            conn.commit()
            raise AssertionError("Duplicate email was not rejected.")
        except Error:
            conn.rollback()
            print("[PASS] Duplicate user email rejected.")

        # 6. Verify invalid booking time is rejected (start_time >= end_time)
        try:
            cursor.execute(
                """
                INSERT INTO bookings (
                    user_id, resource_id, booking_date, start_time, end_time,
                    purpose, status
                )
                VALUES (1, 1, '2027-02-01', '14:00:00', '12:00:00', 'Invalid time', 'Pending')
                """
            )
            conn.commit()
            raise AssertionError("Invalid booking time was not rejected.")
        except Error:
            conn.rollback()
            print("[PASS] Invalid booking time rejected.")

        # 7. Verify invalid foreign key insertion is rejected
        try:
            cursor.execute(
                """
                INSERT INTO bookings (
                    user_id, resource_id, booking_date, start_time, end_time,
                    purpose, status
                )
                VALUES (999999, 1, '2027-02-01', '10:00:00', '11:00:00', 'Invalid FK', 'Pending')
                """
            )
            conn.commit()
            raise AssertionError("Invalid foreign key was not rejected.")
        except Error:
            conn.rollback()
            print("[PASS] Invalid foreign key insertion rejected.")

        # 8. Verify basic CRUD operations
        cursor.execute(
            """
            INSERT INTO users (name, email, password_hash, role)
            VALUES ('Test CRUD User', 'crud.test@example.test', 'hash', 'Student')
            """
        )
        new_user_id = cursor.lastrowid
        cursor.execute(
            "SELECT name FROM users WHERE id = %s", (new_user_id,)
        )
        assert cursor.fetchone()[0] == "Test CRUD User"
        cursor.execute(
            "UPDATE users SET name = 'Updated CRUD User' WHERE id = %s",
            (new_user_id,),
        )
        cursor.execute("DELETE FROM users WHERE id = %s", (new_user_id,))
        conn.commit()
        print("[PASS] Basic CRUD operations verified.")

        print("\nAll database tests passed.")
    finally:
        if conn is not None and conn.is_connected():
            conn.close()


if __name__ == "__main__":
    try:
        run_tests()
    except Exception as exc:
        print(f"[FAIL] {exc}", file=sys.stderr)
        sys.exit(1)
