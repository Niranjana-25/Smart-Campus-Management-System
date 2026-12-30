from functools import wraps

from flask import jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from services.auth_service import AuthService


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()
        identity = get_jwt_identity()
        user = AuthService().get_by_id(identity)
        if not user:
            return jsonify(success=False, message="User account no longer exists"), 401
        return fn(user, *args, **kwargs)
    return wrapper


def roles_required(*allowed_roles):
    def decorator(fn):
        @wraps(fn)
        @login_required
        def wrapper(user, *args, **kwargs):
            if user["role"] not in allowed_roles:
                return jsonify(success=False, message="Administrator access required"), 403
            return fn(user, *args, **kwargs)
        return wrapper
    return decorator
