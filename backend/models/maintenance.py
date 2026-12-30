from database.db_connection import get_db


class MaintenanceModel:
    def create(self, user_id, resource_id, title, description):
        db = get_db()
        cursor = db.cursor()
        cursor.execute(
            """INSERT INTO maintenance
               (user_id, resource_id, complaint_title, complaint_description,
                complaint_date, status)
               VALUES (%s, %s, %s, %s, CURDATE(), 'Open')""",
            (user_id, resource_id, title, description),
        )
        db.commit()
        complaint_id = cursor.lastrowid
        cursor.close()
        return complaint_id

    def list_all(self, user_id=None):
        db = get_db()
        cursor = db.cursor(dictionary=True)
        sql = """SELECT m.*, r.facility_name, r.location,
                        u.name AS submitted_by
                 FROM maintenance m
                 JOIN resources r ON r.id = m.resource_id
                 JOIN users u ON u.id = m.user_id"""
        params = ()
        if user_id is not None:
            sql += " WHERE m.user_id = %s"
            params = (user_id,)
        sql += " ORDER BY m.complaint_date DESC, m.id DESC"
        cursor.execute(sql, params)
        rows = cursor.fetchall()
        cursor.close()
        return rows

    def find_by_id(self, complaint_id):
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute(
            """SELECT m.*, r.facility_name, r.location, u.name AS submitted_by
               FROM maintenance m
               JOIN resources r ON r.id = m.resource_id
               JOIN users u ON u.id = m.user_id
               WHERE m.id = %s LIMIT 1""",
            (complaint_id,),
        )
        row = cursor.fetchone()
        cursor.close()
        return row

    def set_status(self, complaint_id, status):
        db = get_db()
        cursor = db.cursor()
        cursor.execute(
            "UPDATE maintenance SET status = %s WHERE id = %s",
            (status, complaint_id),
        )
        db.commit()
        updated = cursor.rowcount
        cursor.close()
        return updated
