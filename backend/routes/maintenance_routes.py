import mysql.connector
from flask import Blueprint, request

from models.maintenance import MaintenanceModel
from services.maintenance_service import MaintenanceService
from utils.decorators import login_required, roles_required
from utils.responses import success, error


maintenance_bp = Blueprint("maintenance", __name__, url_prefix="/api/maintenance")


def serialize(row):
    result = dict(row)
    if result.get("complaint_date") and hasattr(result["complaint_date"], "isoformat"):
        result["complaint_date"] = result["complaint_date"].isoformat()
    return result


@maintenance_bp.post("")
@login_required
def create_complaint(user):
    data = request.get_json(silent=True) or {}
    try:
        complaint_id = MaintenanceService().create(user["id"], data)
        return success(
            "Maintenance complaint submitted successfully",
            {"complaint_id": complaint_id, "status": "Open"},
            201,
        )
    except LookupError as exc:
        return error(str(exc), 404)
    except ValueError as exc:
        return error(str(exc), 400)
    except mysql.connector.Error:
        return error("Database operation failed", 500)


@maintenance_bp.get("")
@login_required
def list_complaints(user):
    user_id = None if user["role"] == "Admin" else user["id"]
    rows = MaintenanceModel().list_all(user_id=user_id)
    return success(
        "Maintenance complaints retrieved successfully",
        {"complaints": [serialize(row) for row in rows]},
    )


@maintenance_bp.get("/<int:complaint_id>")
@login_required
def get_complaint(user, complaint_id):
    complaint = MaintenanceModel().find_by_id(complaint_id)
    if not complaint:
        return error("Complaint not found", 404)
    if user["role"] != "Admin" and complaint["user_id"] != user["id"]:
        return error("You can view only your own complaints", 403)
    return success(
        "Complaint retrieved successfully",
        {"complaint": serialize(complaint)},
    )


@maintenance_bp.put("/<int:complaint_id>/status")
@roles_required("Admin")
def update_status(_user, complaint_id):
    data = request.get_json(silent=True) or {}
    status = data.get("status")
    try:
        MaintenanceService().set_status(complaint_id, status)
        return success(
            "Complaint status updated successfully",
            {"complaint_id": complaint_id, "status": status},
        )
    except LookupError as exc:
        return error(str(exc), 404)
    except ValueError as exc:
        return error(str(exc), 400)
    except mysql.connector.Error:
        return error("Database operation failed", 500)
