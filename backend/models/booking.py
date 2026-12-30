from database.db_connection import get_db


class BookingModel:
    def find_by_id(self, booking_id, for_update=False):
        db = get_db()
        cursor = db.cursor(dictionary=True)
        sql = "SELECT * FROM bookings WHERE id = %s"
        if for_update:
            sql += " FOR UPDATE"
        sql += " LIMIT 1"
        cursor.execute(sql, (booking_id,))
        row = cursor.fetchone()
        cursor.close()
        return row

    def list_for_user(self, user_id):
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute(
            """SELECT b.*, r.facility_name, r.facility_type, r.location
               FROM bookings b
               JOIN resources r ON r.id = b.resource_id
               WHERE b.user_id = %s
               ORDER BY b.booking_date DESC, b.start_time DESC""",
            (user_id,),
        )
        rows = cursor.fetchall()
        cursor.close()
        return rows

    def list_all(self, status=None):
        db = get_db()
        cursor = db.cursor(dictionary=True)
        sql = """SELECT b.*, r.facility_name, r.facility_type, r.location,
                        u.name AS user_name, u.email AS user_email
                 FROM bookings b
                 JOIN resources r ON r.id = b.resource_id
                 JOIN users u ON u.id = b.user_id"""
        params = ()
        if status:
            sql += " WHERE b.status = %s"
            params = (status,)
        sql += " ORDER BY b.booking_date DESC, b.start_time DESC"
        cursor.execute(sql, params)
        rows = cursor.fetchall()
        cursor.close()
        return rows

    def lock_resource_and_check_available(self, resource_id):
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute(
            "SELECT id, availability_status FROM resources WHERE id = %s FOR UPDATE",
            (resource_id,),
        )
        resource = cursor.fetchone()
        cursor.close()
        return resource

    def has_conflict(self, resource_id, booking_date, start_time, end_time,
                     statuses=("Pending", "Approved"), exclude_id=None):
        db = get_db()
        cursor = db.cursor()
        placeholders = ",".join(["%s"] * len(statuses))
        sql = f"""SELECT id FROM bookings
                  WHERE resource_id = %s
                    AND booking_date = %s
                    AND start_time < %s
                    AND end_time > %s
                    AND status IN ({placeholders})"""
        params = [resource_id, booking_date, end_time, start_time]
        params.extend(statuses)
        if exclude_id is not None:
            sql += " AND id <> %s"
            params.append(exclude_id)
        sql += " LIMIT 1"
        cursor.execute(sql, tuple(params))
        conflict = cursor.fetchone()
        cursor.close()
        return conflict is not None

    def create(self, user_id, resource_id, booking_date, start_time, end_time, purpose):
        db = get_db()
        cursor = db.cursor()
        cursor.execute(
            """INSERT INTO bookings
               (user_id, resource_id, booking_date, start_time, end_time, purpose, status)
               VALUES (%s, %s, %s, %s, %s, %s, 'Pending')""",
            (user_id, resource_id, booking_date, start_time, end_time, purpose),
        )
        booking_id = cursor.lastrowid
        cursor.close()
        return booking_id

    def set_status(self, booking_id, status):
        db = get_db()
        cursor = db.cursor()
        cursor.execute("UPDATE bookings SET status = %s WHERE id = %s", (status, booking_id))
        updated = cursor.rowcount
        cursor.close()
        return updated
