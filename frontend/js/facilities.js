(function () {
  "use strict";
  const S = window.SmartCampus;
  if (!S.protect("student")) return;
  const grid = document.getElementById("facilityGrid");
  if (!grid) return;
  let facilities = [];
  function render() {
    const search = document.getElementById("facilitySearch").value.toLowerCase();
    const type = document.getElementById("typeFilter").value;
    const status = document.getElementById("statusFilter").value;
    const filtered = facilities.filter(x =>
      (!search || ((x.facility_name || "") + " " + (x.location || "")).toLowerCase().indexOf(search) >= 0) &&
      (!type || x.facility_type === type) &&
      (!status || x.availability_status === status)
    );
    grid.innerHTML = filtered.map(x => '<div class="col-md-6 col-xl-4"><div class="card facility-card"><div class="card-body"><div class="d-flex justify-content-between align-items-start gap-2 mb-2"><h5 class="fw-bold mb-0">' + S.escapeHtml(x.facility_name) + '</h5>' + S.statusBadge(x.availability_status) + '</div><p class="text-muted small mb-1"><i class="bi bi-tag me-1"></i>' + S.escapeHtml(x.facility_type) + '</p><p class="text-muted small mb-1"><i class="bi bi-geo-alt me-1"></i>' + S.escapeHtml(x.location) + '</p><p class="text-muted small mb-3"><i class="bi bi-people me-1"></i>Capacity: ' + S.escapeHtml(x.capacity) + '</p><a class="btn btn-primary btn-sm ' + (x.availability_status !== "Available" ? "disabled" : "") + '" href="booking.html?facility=' + encodeURIComponent(x.id) + '">Book Now</a></div></div></div>').join("") || '<div class="empty-state col-12">No facilities match the filters.</div>';
  }
  async function load() {
    grid.innerHTML = Array.from({ length: 6 }, () => '<div class="col-md-6 col-xl-4"><div class="skeleton skeleton-card"></div></div>').join("");
    try {
      const res = await S.api("/api/resources");
      facilities = S.unwrap(res, "resources") || [];
      render();
    } catch (err) {
      grid.innerHTML = '<div class="empty-state col-12">' + S.escapeHtml(err.message) + '</div>';
      S.toast(err.message, "danger");
    }
  }
  ["facilitySearch", "typeFilter", "statusFilter"].forEach(id => document.getElementById(id).addEventListener("input", render));
  load();
})();
