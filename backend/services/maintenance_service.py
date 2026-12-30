from models.maintenance import MaintenanceModel
from models.resource import ResourceModel


VALID_STATUSES = ("Open", "In Progress", "Resolved")


class MaintenanceService:
    def __init__(self):
        self.model = MaintenanceModel()

    def create(self, user_id, data):
        try:
            resource_id = int(data.get("resource_id"))
        except (TypeError, ValueError):
            raise ValueError("A valid resource ID is required")
        title = (data.get("title") or data.get("complaint_title") or "").strip()
        description = (
            data.get("description") or data.get("complaint_description") or ""
        ).strip()
        if not title:
            raise ValueError("Complaint title is required")
        if not description:
            raise ValueError("Complaint description is required")
        if not ResourceModel().find_by_id(resource_id):
            raise LookupError("Facility not found")
        return self.model.create(user_id, resource_id, title, description)

    def set_status(self, complaint_id, status):
        if status not in VALID_STATUSES:
            raise ValueError("Status must be Open, In Progress or Resolved")
        if not self.model.find_by_id(complaint_id):
            raise LookupError("Complaint not found")
        return self.model.set_status(complaint_id, status)
