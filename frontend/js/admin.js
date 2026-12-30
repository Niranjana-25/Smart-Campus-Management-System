(function () {
  "use strict";
  const S = window.SmartCampus;
  if (!S.protect("admin")) return;
  const stats = document.getElementById("adminStats");
  const facilityTable = document.getElementById("facilityTable");
  const bookingTable = document.getElementById("adminBookingTable");
  const maintenanceTable = document.getElementById("adminMaintenanceTable");

  if (stats) {
    Promise.all([S.api("/api/admin/dashboard"), S.api("/api/resources")]).then(([dashRes, fRes]) => {
      const s = S.unwrap(dashRes, "statistics") || {};
      const f = S.unwrap(fRes, "resources") || [];
      const values = [
        s.total_facilities || 0,
        s.total_bookings || 0,
        s.pending_bookings || 0,
        s.approved_bookings || 0,
        s.total_maintenance_complaints || 0
      ];
      const labels = ["Total Facilities", "Booking Requests", "Pending Requests", "Approved Bookings", "Maintenance Complaints"];
      const icons = ["bi-buildings", "bi-calendar-check", "bi-hourglass", "bi-check-circle", "bi-tools"];
      stats.innerHTML = values.map((v, i) => '<div class="col-sm-6 col-xl"><div class="card stat-card"><div class="card-body d-flex align-items-center"><div class="stat-icon me-3"><i class="bi ' + icons[i] + '"></i></div><div><h3 class="mb-0">' + v + '</h3><small>' + labels[i] + '</small></div></div></div></div>').join("");
      document.getElementById("usageOverview").innerHTML = f.map(x => '<div class="mb-3"><div class="d-flex justify-content-between"><span>' + S.escapeHtml(x.facility_name) + '</span><small>' + S.escapeHtml(x.availability_status) + '</small></div><div class="usage-bar"><div style="width:' + (x.availability_status === "Available" ? 85 : x.availability_status === "Maintenance" ? 45 : 15) + '%"></div></div></div>').join("") || '<div class="empty-state">No facilities added yet.</div>';
    }).catch(err => S.toast(err.message, "danger"));
  }

  if (facilityTable) {
    let facilities = [];
    function render() {
      const q = document.getElementById("facilitySearch").value.toLowerCase();
      const t = document.getElementById("facilityTypeFilter").value;
      facilityTable.innerHTML = facilities.filter(x =>
        (!q || ((x.facility_name || "") + " " + (x.location || "")).toLowerCase().indexOf(q) >= 0) &&
        (!t || x.facility_type === t)
      ).map(x => '<tr><td>' + x.id + '</td><td>' + S.escapeHtml(x.facility_name) + '</td><td>' + S.escapeHtml(x.facility_type) + '</td><td>' + S.escapeHtml(x.location) + '</td><td>' + S.escapeHtml(x.capacity) + '</td><td>' + S.statusBadge(x.availability_status) + '</td><td><button class="btn btn-outline-primary btn-sm me-1" data-edit="' + x.id + '"><i class="bi bi-pencil"></i></button><button class="btn btn-outline-danger btn-sm" data-delete="' + x.id + '"><i class="bi bi-trash"></i></button></td></tr>').join("") || '<tr><td colspan="7" class="empty-state">No facilities found.</td></tr>';
      facilityTable.querySelectorAll("[data-edit]").forEach(b => b.onclick = () => edit(Number(b.dataset.edit)));
      facilityTable.querySelectorAll("[data-delete]").forEach(b => b.onclick = () => remove(Number(b.dataset.delete)));
    }
    async function load() {
      try {
        const res = await S.api("/api/resources");
        facilities = S.unwrap(res, "resources") || [];
        render();
      } catch (err) { S.toast(err.message, "danger"); }
    }
    function edit(id) {
      const x = facilities.find(v => v.id === id);
      const f = document.getElementById("facilityForm");
      Object.keys(x).forEach(k => { if (f.elements[k]) f.elements[k].value = x[k]; });
      new bootstrap.Modal(document.getElementById("facilityModal")).show();
    }
    async function remove(id) {
      if (!S.confirmAction("Delete this facility?")) return;
      try {
        await S.api("/api/resources/" + id, { method: "DELETE" });
        S.toast("Facility deleted.", "success");
        load();
      } catch (err) { S.toast(err.message, "danger"); }
    }
    document.getElementById("facilitySearch").oninput = render;
    document.getElementById("facilityTypeFilter").onchange = render;
    document.getElementById("addFacilityBtn").onclick = () => {
      document.getElementById("facilityForm").reset();
      document.getElementById("facilityId").value = "";
    };
    document.getElementById("facilityForm").onsubmit = async function (e) {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(this));
      const id = data.id;
      delete data.id;
      data.capacity = Number(data.capacity);
      try {
        if (id) await S.api("/api/resources/" + id, { method: "PUT", body: JSON.stringify(data) });
        else await S.api("/api/resources", { method: "POST", body: JSON.stringify(data) });
        bootstrap.Modal.getInstance(document.getElementById("facilityModal")).hide();
        S.toast("Facility saved.", "success");
        load();
      } catch (err) { S.toast(err.message, "danger"); }
    };
    load();
  }

  if (bookingTable) {
    let bookings = [];
    function render() {
      const f = document.getElementById("bookingStatusFilter").value;
      bookingTable.innerHTML = bookings.filter(x => !f || x.status === f).map(x => '<tr><td>' + x.id + '</td><td>' + S.escapeHtml(x.user_name) + '</td><td>' + S.escapeHtml(x.facility_name) + '</td><td>' + S.escapeHtml(x.booking_date) + '</td><td>' + S.escapeHtml(x.start_time) + '-' + S.escapeHtml(x.end_time) + '</td><td>' + S.escapeHtml(x.purpose) + '</td><td>' + S.statusBadge(x.status) + '</td><td>' + (x.status === "Pending" ? '<button class="btn btn-success btn-sm me-1" data-approve="' + x.id + '">Approve</button><button class="btn btn-danger btn-sm" data-reject="' + x.id + '">Reject</button>' : "-") + '</td></tr>').join("") || '<tr><td colspan="8" class="empty-state">No bookings.</td></tr>';
      bookingTable.querySelectorAll("[data-approve]").forEach(b => b.onclick = () => change(b.dataset.approve, "approve"));
      bookingTable.querySelectorAll("[data-reject]").forEach(b => b.onclick = () => change(b.dataset.reject, "reject"));
    }
    async function change(id, action) {
      if (!S.confirmAction(action === "approve" ? "Approve this booking?" : "Reject this booking?")) return;
      try {
        await S.api("/api/bookings/" + id + "/" + action, { method: "PUT", body: "{}" });
        S.toast("Booking " + action + "d.", "success");
        load();
      } catch (err) { S.toast(err.message, "danger"); }
    }
    async function load() {
      try {
        const res = await S.api("/api/bookings");
        bookings = S.unwrap(res, "bookings") || [];
        render();
      } catch (err) { S.toast(err.message, "danger"); }
    }
    document.getElementById("bookingStatusFilter").onchange = render;
    load();
  }

  if (maintenanceTable) {
    let complaints = [];
    function render() {
      const f = document.getElementById("maintenanceStatusFilter").value;
      maintenanceTable.innerHTML = complaints.filter(x => !f || x.status === f).map(x => '<tr><td>' + x.id + '</td><td>' + S.escapeHtml(x.submitted_by) + '</td><td>' + S.escapeHtml(x.facility_name) + '</td><td>' + S.escapeHtml(x.complaint_title) + '</td><td>' + S.escapeHtml(x.complaint_description) + '</td><td>' + S.escapeHtml(x.complaint_date) + '</td><td>' + S.statusBadge(x.status) + '</td><td><select class="form-select form-select-sm" data-status="' + x.id + '"><option>Open</option><option>In Progress</option><option>Resolved</option></select></td></tr>').join("") || '<tr><td colspan="8" class="empty-state">No complaints.</td></tr>';
      maintenanceTable.querySelectorAll("[data-status]").forEach(s => {
        s.value = complaints.find(x => x.id === Number(s.dataset.status)).status;
        s.onchange = async () => {
          try {
            await S.api("/api/maintenance/" + s.dataset.status + "/status", { method: "PUT", body: JSON.stringify({ status: s.value }) });
            S.toast("Status updated.", "success");
            load();
          } catch (err) { S.toast(err.message, "danger"); }
        };
      });
    }
    async function load() {
      try {
        const res = await S.api("/api/maintenance");
        complaints = S.unwrap(res, "complaints") || [];
        render();
      } catch (err) { S.toast(err.message, "danger"); }
    }
    document.getElementById("maintenanceStatusFilter").onchange = render;
    load();
  }
})();
