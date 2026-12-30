import mysql.connector
from flask import Blueprint, request
from flask_jwt_extended import jwt_required

from services.auth_service import AuthService
from utils.responses import success, error


auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    try:
        user = AuthService().register(data)
        return success("User registered successfully", {"user": user}, 201)
    except ValueError as exc:
        return error(str(exc), 400)
    except mysql.connector.IntegrityError:
        return error("An account with this email already exists", 409)
    except mysql.connector.Error as exc:
        return error("Database operation failed", 500)


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    try:
        result = AuthService().login(data.get("email"), data.get("password"))
        return success("Login successful", result)
    except ValueError as exc:
        return error(str(exc), 401)
    except mysql.connector.Error:
        return error("Database operation failed", 500)


@auth_bp.post("/logout")
@jwt_required()
def logout():
    return success("Logged out successfully")
