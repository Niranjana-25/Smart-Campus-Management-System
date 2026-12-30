from datetime import timedelta

import mysql.connector
from flask import Blueprint, request

from models.booking import BookingModel
from services.booking_service import BookingService
from utils.decorators import login_required, roles_required
from utils.responses import success, error


booking_bp = Blueprint("bookings", __name__, url_prefix="/api/bookings")


def _format_time(value):
    if isinstance(value, timedelta):
        total_seconds = int(value.total_seconds())
        hours, remainder = divmod(total_seconds, 3600)
        minutes = remainder // 60
        return f"{hours:02d}:{minutes:02d}"
    if hasattr(value, "isoformat"):
        return value.isoformat(timespec="minutes")
    return value


def serialize(row):
    if not row:
        return row
    result = dict(row)
    for key in ("booking_date", "complaint_date"):
        if key in result and hasattr(result[key], "isoformat"):
            result[key] = result[key].isoformat()
    for key in ("start_time", "end_time"):
        if key in result and result[key] is not None:
            result[key] = _format_time(result[key])
    return result


@booking_bp.post("")
@login_required
def create_booking(user):
    data = request.get_json(silent=True) or {}
    try:
        booking_id = BookingService().create(user["id"], data)
        return success(
            "Booking request submitted successfully",
            {"booking_id": booking_id, "status": "Pending"},
            201,
        )
    except LookupError as exc:
        return error(str(exc), 404)
    except ValueError as exc:
        return error(str(exc), 400)
    except mysql.connector.Error:
        return error("Database operation failed", 500)


@booking_bp.get("/my")
@login_required
def my_bookings(user):
    rows = BookingModel().list_for_user(user["id"])
    return success(
        "Booking history retrieved successfully",
        {"bookings": [serialize(row) for row in rows]},
    )


@booking_bp.get("")
@roles_required("Admin")
def all_bookings(_user):
    status = request.args.get("status")
    rows = BookingModel().list_all(status=status)
    return success(
        "Booking requests retrieved successfully",
        {"bookings": [serialize(row) for row in rows]},
    )


@booking_bp.get("/<int:booking_id>")
@login_required
def get_booking(user, booking_id):
    booking = BookingModel().find_by_id(booking_id)
    if not booking:
        return error("Booking request not found", 404)
    if user["role"] != "Admin" and booking["user_id"] != user["id"]:
        return error("You can view only your own booking history", 403)
    return success(
        "Booking request retrieved successfully",
        {"booking": serialize(booking)},
    )


@booking_bp.put("/<int:booking_id>/approve")
@roles_required("Admin")
def approve_booking(_user, booking_id):
    try:
        BookingService().approve(booking_id)
        return success("Booking approved successfully", {"booking_id": booking_id, "status": "Approved"})
    except LookupError as exc:
        return error(str(exc), 404)
    except ValueError as exc:
        return error(str(exc), 409)
    except mysql.connector.Error:
        return error("Database operation failed", 500)


@booking_bp.put("/<int:booking_id>/reject")
@roles_required("Admin")
def reject_booking(_user, booking_id):
    try:
        BookingService().reject(booking_id)
        return success("Booking rejected successfully", {"booking_id": booking_id, "status": "Rejected"})
    except LookupError as exc:
        return error(str(exc), 404)
    except ValueError as exc:
        return error(str(exc), 409)
    except mysql.connector.Error:
        return error("Database operation failed", 500)


@booking_bp.put("/<int:booking_id>/cancel")
@login_required
def cancel_booking(user, booking_id):
    try:
        BookingService().cancel(
            booking_id, user["id"], is_admin=user["role"] == "Admin"
        )
        return success("Booking cancelled successfully", {"booking_id": booking_id, "status": "Cancelled"})
    except LookupError as exc:
        return error(str(exc), 404)
    except PermissionError as exc:
        return error(str(exc), 403)
    except ValueError as exc:
        return error(str(exc), 409)
    except mysql.connector.Error:
        return error("Database operation failed", 500)
