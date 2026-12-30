from models.resource import ResourceModel
from utils.validators import positive_integer


FACILITY_TYPES = (
    "Classroom",
    "Computer Laboratory",
    "Science Laboratory",
    "Seminar Hall",
    "Conference Room",
)


class ResourceService:
    def __init__(self):
        self.model = ResourceModel()

    def validate(self, data, require_all=True):
        name = (data.get("facility_name") or "").strip()
        facility_type = data.get("facility_type")
        location = (data.get("location") or "").strip()
        capacity = positive_integer(data.get("capacity"))
        availability = data.get("availability_status", "Available")

        if require_all and not name:
            raise ValueError("Facility name is required")
        if require_all and facility_type not in FACILITY_TYPES:
            raise ValueError("Invalid facility type")
        if require_all and not location:
            raise ValueError("Location is required")
        if require_all and capacity is None:
            raise ValueError("Capacity must be a positive integer")
        if availability not in ("Available", "Maintenance", "Unavailable"):
            raise ValueError("Availability status must be Available, Maintenance or Unavailable")

        result = {
            "facility_name": name,
            "facility_type": facility_type,
            "location": location,
            "capacity": capacity,
            "availability_status": availability,
        }
        if not require_all:
            return {key: value for key, value in result.items() if value not in (None, "")}
        return result
