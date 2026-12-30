from database.db_connection import get_db


class ResourceModel:
    def list(self, resource_type=None, search=None, available=None):
        db = get_db()
        cursor = db.cursor(dictionary=True)
        clauses = []
        params = []
        if resource_type:
            clauses.append("facility_type = %s")
            params.append(resource_type)
        if available is not None:
            clauses.append("availability_status = %s")
            params.append("Available" if available else "Unavailable")
        if search:
            clauses.append("(facility_name LIKE %s OR location LIKE %s)")
            params.extend((f"%{search}%", f"%{search}%"))

        sql = "SELECT * FROM resources"
        if clauses:
            sql += " WHERE " + " AND ".join(clauses)
        sql += " ORDER BY id"
        cursor.execute(sql, tuple(params))
        rows = cursor.fetchall()
        cursor.close()
        return rows

    def find_by_id(self, resource_id):
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT * FROM resources WHERE id = %s LIMIT 1", (resource_id,))
        row = cursor.fetchone()
        cursor.close()
        return row

    def create(self, data):
        db = get_db()
        cursor = db.cursor()
        cursor.execute(
            """INSERT INTO resources
               (facility_name, facility_type, location, capacity, availability_status)
               VALUES (%s, %s, %s, %s, %s)""",
            (
                data["facility_name"],
                data["facility_type"],
                data["location"],
                data["capacity"],
                data["availability_status"],
            ),
        )
        db.commit()
        resource_id = cursor.lastrowid
        cursor.close()
        return resource_id

    def update(self, resource_id, data):
        db = get_db()
        cursor = db.cursor()
        cursor.execute(
            """UPDATE resources
               SET facility_name=%s, facility_type=%s, location=%s,
                   capacity=%s, availability_status=%s
               WHERE id=%s""",
            (
                data["facility_name"],
                data["facility_type"],
                data["location"],
                data["capacity"],
                data["availability_status"],
                resource_id,
            ),
        )
        db.commit()
        updated = cursor.rowcount
        cursor.close()
        return updated

    def delete(self, resource_id):
        db = get_db()
        cursor = db.cursor()
        cursor.execute("DELETE FROM resources WHERE id = %s", (resource_id,))
        db.commit()
        deleted = cursor.rowcount
        cursor.close()
        return deleted
