import mysql.connector
from flask import Blueprint, request

from models.resource import ResourceModel
from services.resource_service import ResourceService
from utils.decorators import login_required, roles_required
from utils.responses import success, error


resource_bp = Blueprint("resources", __name__, url_prefix="/api/resources")


@resource_bp.get("")
@login_required
def list_resources(_user):
    available = None
    if request.args.get("available") is not None:
        available = request.args.get("available").lower() in ("true", "1", "yes")
    rows = ResourceModel().list(
        resource_type=request.args.get("type"),
        search=request.args.get("search"),
        available=available,
    )
    return success("Facilities retrieved successfully", {"resources": rows})


@resource_bp.get("/<int:resource_id>")
@login_required
def get_resource(_user, resource_id):
    resource = ResourceModel().find_by_id(resource_id)
    if not resource:
        return error("Facility not found", 404)
    return success("Facility retrieved successfully", {"resource": resource})


@resource_bp.post("")
@roles_required("Admin")
def create_resource(_user):
    data = request.get_json(silent=True) or {}
    try:
        validated = ResourceService().validate(data)
        resource_id = ResourceModel().create(validated)
        return success(
            "Facility added successfully",
            {"resource_id": resource_id, "resource": {"id": resource_id, **validated}},
            201,
        )
    except ValueError as exc:
        return error(str(exc), 400)
    except mysql.connector.Error:
        return error("Database operation failed", 500)


@resource_bp.put("/<int:resource_id>")
@roles_required("Admin")
def update_resource(_user, resource_id):
    data = request.get_json(silent=True) or {}
    existing = ResourceModel().find_by_id(resource_id)
    if not existing:
        return error("Facility not found", 404)
    try:
        merged = {
            "facility_name": data.get("facility_name", existing["facility_name"]),
            "facility_type": data.get("facility_type", existing["facility_type"]),
            "location": data.get("location", existing["location"]),
            "capacity": data.get("capacity", existing["capacity"]),
            "availability_status": data.get(
                "availability_status", existing["availability_status"]
            ),
        }
        validated = ResourceService().validate(merged)
        ResourceModel().update(resource_id, validated)
        return success("Facility updated successfully", {"resource": {"id": resource_id, **validated}})
    except ValueError as exc:
        return error(str(exc), 400)
    except mysql.connector.Error:
        return error("Database operation failed", 500)


@resource_bp.delete("/<int:resource_id>")
@roles_required("Admin")
def delete_resource(_user, resource_id):
    try:
        if not ResourceModel().delete(resource_id):
            return error("Facility not found", 404)
        return success("Facility deleted successfully")
    except mysql.connector.IntegrityError:
        return error("Facility cannot be deleted because it has related records", 409)
    except mysql.connector.Error:
        return error("Database operation failed", 500)


@resource_bp.get("/<int:resource_id>/availability")
@login_required
def resource_availability(_user, resource_id):
    resource = ResourceModel().find_by_id(resource_id)
    if not resource:
        return error("Facility not found", 404)
    return success(
        "Facility availability retrieved successfully",
        {
            "resource_id": resource_id,
            "availability_status": resource["availability_status"],
            "available": resource["availability_status"] == "Available",
        },
    )
