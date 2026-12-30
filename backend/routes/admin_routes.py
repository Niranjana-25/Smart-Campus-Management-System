from flask import Blueprint, request

from database.db_connection import get_db
from utils.decorators import roles_required
from utils.responses import success


admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@admin_bp.get("/dashboard")
@roles_required("Admin")
def dashboard(_user):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    cursor.execute(
        """SELECT
             (SELECT COUNT(*) FROM resources) AS total_facilities,
             (SELECT COUNT(*) FROM bookings) AS total_bookings,
             (SELECT COUNT(*) FROM bookings WHERE status='Pending') AS pending_bookings,
             (SELECT COUNT(*) FROM bookings WHERE status='Approved') AS approved_bookings,
             (SELECT COUNT(*) FROM bookings WHERE status='Rejected') AS rejected_bookings,
             (SELECT COUNT(*) FROM maintenance) AS total_maintenance_complaints,
             (SELECT COUNT(*) FROM maintenance WHERE status='Open') AS open_complaints,
             (SELECT COUNT(*) FROM maintenance WHERE status='In Progress') AS in_progress_complaints,
             (SELECT COUNT(*) FROM maintenance WHERE status='Resolved') AS resolved_complaints"""
    )
    stats = cursor.fetchone()
    cursor.close()
    return success("Dashboard statistics retrieved successfully", {"statistics": stats})


@admin_bp.get("/usage-reports")
@roles_required("Admin")
def usage_reports(_user):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    status = request.args.get("status")
    sql = """SELECT r.id, r.facility_name, r.facility_type, r.location,
                    COUNT(b.id) AS booking_count,
                    SUM(CASE WHEN b.status='Approved' THEN 1 ELSE 0 END) AS approved_count,
                    SUM(CASE WHEN b.status='Pending' THEN 1 ELSE 0 END) AS pending_count
             FROM resources r
             LEFT JOIN bookings b ON b.resource_id = r.id"""
    params = ()
    if status:
        sql += " WHERE b.status = %s"
        params = (status,)
    sql += " GROUP BY r.id, r.facility_name, r.facility_type, r.location ORDER BY booking_count DESC"
    cursor.execute(sql, params)
    rows = cursor.fetchall()
    cursor.close()
    for row in rows:
        for key in ("booking_count", "approved_count", "pending_count"):
            row[key] = int(row.get(key) or 0)
    return success(
        "Facility usage report retrieved successfully",
        {"usage_reports": rows},
    )
