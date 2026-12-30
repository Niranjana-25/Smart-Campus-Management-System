from database.db_connection import get_db
from models.booking import BookingModel
from utils.validators import parse_date, validate_time_range


class BookingService:
    def __init__(self):
        self.model = BookingModel()

    @staticmethod
    def _begin_transaction(db):
        if db.in_transaction:
            db.commit()
        db.start_transaction()

    def create(self, user_id, data):
        resource_id = data.get("resource_id")
        purpose = (data.get("purpose") or data.get("booking_purpose") or "").strip()
        try:
            resource_id = int(resource_id)
        except (TypeError, ValueError):
            raise ValueError("A valid resource ID is required")
        if not purpose:
            raise ValueError("Booking purpose is required")

        booking_date = parse_date(data.get("booking_date"))
        start_time, end_time = validate_time_range(
            data.get("start_time"), data.get("end_time")
        )

        db = get_db()
        try:
            self._begin_transaction(db)
            resource = self.model.lock_resource_and_check_available(resource_id)
            if not resource:
                raise LookupError("Facility not found")
            if resource["availability_status"] != "Available":
                raise ValueError("The selected facility is not available")
            if self.model.has_conflict(
                resource_id, booking_date, start_time, end_time
            ):
                raise ValueError("The facility is already booked for an overlapping time slot")
            booking_id = self.model.create(
                user_id, resource_id, booking_date, start_time, end_time, purpose
            )
            db.commit()
            return booking_id
        except Exception:
            db.rollback()
            raise

    def approve(self, booking_id):
        db = get_db()
        try:
            self._begin_transaction(db)
            booking = self.model.find_by_id(booking_id, for_update=True)
            if not booking:
                raise LookupError("Booking request not found")
            if booking["status"] != "Pending":
                raise ValueError("Only pending bookings can be approved")

            resource = self.model.lock_resource_and_check_available(booking["resource_id"])
            if not resource or resource["availability_status"] != "Available":
                raise ValueError("The selected facility is not available")
            if self.model.has_conflict(
                booking["resource_id"],
                booking["booking_date"],
                booking["start_time"],
                booking["end_time"],
                statuses=("Approved",),
                exclude_id=booking_id,
            ):
                raise ValueError("Another approved booking overlaps this time slot")

            self.model.set_status(booking_id, "Approved")
            db.commit()
            return True
        except Exception:
            db.rollback()
            raise

    def reject(self, booking_id):
        db = get_db()
        try:
            self._begin_transaction(db)
            booking = self.model.find_by_id(booking_id, for_update=True)
            if not booking:
                raise LookupError("Booking request not found")
            if booking["status"] != "Pending":
                raise ValueError("Only pending bookings can be rejected")
            self.model.set_status(booking_id, "Rejected")
            db.commit()
            return True
        except Exception:
            db.rollback()
            raise

    def cancel(self, booking_id, user_id, is_admin=False):
        db = get_db()
        try:
            self._begin_transaction(db)
            booking = self.model.find_by_id(booking_id, for_update=True)
            if not booking:
                raise LookupError("Booking request not found")
            if not is_admin and booking["user_id"] != user_id:
                raise PermissionError("You cannot cancel another user's booking")
            if booking["status"] not in ("Pending", "Approved"):
                raise ValueError("This booking cannot be cancelled")
            self.model.set_status(booking_id, "Cancelled")
            db.commit()
            return True
        except Exception:
            db.rollback()
            raise
