from flask_jwt_extended import create_access_token
from werkzeug.security import check_password_hash, generate_password_hash

from models.user import UserModel
from utils.validators import valid_email


class AuthService:
    def __init__(self):
        self.model = UserModel()

    def get_by_id(self, user_id):
        try:
            user = self.model.find_by_id(int(user_id))
        except (TypeError, ValueError):
            return None
        if user:
            user["password_hash"] = user.get("password_hash") or user.get("password")
        return user

    def register(self, data):
        name = (data.get("name") or "").strip()
        email = (data.get("email") or "").strip().lower()
        password = data.get("password")
        role = data.get("role", "Student")

        if not name:
            raise ValueError("Name is required")
        if not valid_email(email):
            raise ValueError("A valid email address is required")
        if not isinstance(password, str) or len(password) < 8:
            raise ValueError("Password must be at least 8 characters")
        if role not in ("Student", "Staff", "Admin"):
            raise ValueError("Role must be Student, Staff or Admin")
        if self.model.find_by_email(email):
            raise ValueError("An account with this email already exists")

        user_id = self.model.create(name, email, generate_password_hash(password), role)
        return {"id": user_id, "name": name, "email": email, "role": role}

    def login(self, email, password):
        if not email or not password:
            raise ValueError("Email and password are required")
        user = self.model.find_by_email(email.strip().lower())
        password_hash = user.get("password_hash") or user.get("password") if user else None
        if not user or not password_hash or not check_password_hash(password_hash, password):
            raise ValueError("Invalid email or password")

        token = create_access_token(identity=str(user["id"]))
        return {
            "access_token": token,
            "user": {
                "id": user["id"],
                "name": user.get("name") or user.get("full_name"),
                "email": user["email"],
                "role": user["role"],
            },
        }
