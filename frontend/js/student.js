(function () {
  "use strict";
  const S = window.SmartCampus;
  if (!S.protect("student")) return;
  const stats = document.getElementById("stats");
  if (!stats) return;
  stats.innerHTML = S.skeletonCards(4, "col-sm-6 col-xl-3");
  document.getElementById("recentBookings").innerHTML = S.skeletonRows(3, 3);
  document.getElementById("recentMaintenance").innerHTML = S.skeletonRows(3, 2);

  async function load() {
    try {
      const [facilitiesRes, bookingsRes, maintenanceRes] = await Promise.all([
        S.api("/api/resources"), S.api("/api/bookings/my"), S.api("/api/maintenance")
      ]);
      const facilities = S.unwrap(facilitiesRes, "resources") || [];
      const bookings = S.unwrap(bookingsRes, "bookings") || [];
      const maintenance = S.unwrap(maintenanceRes, "complaints") || [];
      const available = facilities.filter(x => x.availability_status === "Available").length;
      const pending = bookings.filter(x => x.status === "Pending").length;
      const approved = bookings.filter(x => x.status === "Approved").length;
      stats.innerHTML = [
        ["Available Facilities", available, "bi-buildings"],
        ["Total Bookings", bookings.length, "bi-calendar-check"],
        ["Pending", pending, "bi-hourglass-split"],
        ["Approved", approved, "bi-check-circle"]
      ].map(x => '<div class="col-sm-6 col-xl-3"><div class="card stat-card"><div class="card-body d-flex align-items-center"><div class="stat-icon me-3"><i class="bi ' + x[2] + '"></i></div><div><h3 class="mb-0 fw-bold">' + x[1] + '</h3><small class="text-muted">' + x[0] + '</small></div></div></div></div>').join("");
      document.getElementById("recentBookings").innerHTML = bookings.slice(0, 5).map(x => "<tr><td class='fw-medium'>" + S.escapeHtml(x.facility_name) + "</td><td>" + S.escapeHtml(x.booking_date) + "</td><td>" + S.statusBadge(x.status) + "</td></tr>").join("") || '<tr><td colspan="3" class="empty-state">No bookings yet.</td></tr>';
      document.getElementById("recentMaintenance").innerHTML = maintenance.slice(0, 5).map(x => "<tr><td>" + S.escapeHtml(x.complaint_title) + "</td><td>" + S.statusBadge(x.status) + "</td></tr>").join("") || '<tr><td colspan="2" class="empty-state">No complaints yet.</td></tr>';
    } catch (err) { S.toast(err.message, "danger"); }
  }
  load();
})();
