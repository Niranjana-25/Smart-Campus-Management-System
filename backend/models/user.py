from database.db_connection import get_db


class UserModel:
    def find_by_email(self, email):
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT * FROM users WHERE email = %s LIMIT 1", (email,))
        row = cursor.fetchone()
        cursor.close()
        return row

    def find_by_id(self, user_id):
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute("SELECT * FROM users WHERE id = %s LIMIT 1", (user_id,))
        row = cursor.fetchone()
        cursor.close()
        return row

    def create(self, name, email, password_hash, role):
        db = get_db()
        cursor = db.cursor()
        cursor.execute(
            "INSERT INTO users (name, email, password_hash, role) VALUES (%s, %s, %s, %s)",
            (name, email.lower(), password_hash, role),
        )
        db.commit()
        user_id = cursor.lastrowid
        cursor.close()
        return user_id
