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
    const filtered = facilities.filter(x => (!search || (x.name + x.location).toLowerCase().indexOf(search) >= 0) && (!type || x.type === type) && (!status || x.status === status));
    grid.innerHTML = filtered.map(x => '<div class="col-md-6 col-xl-4"><div class="card facility-card"><div class="card-body"><div class="d-flex justify-content-between"><h5>' + S.escapeHtml(x.name) + '</h5>' + S.statusBadge(x.status) + '</div><p class="text-muted mb-1"><i class="bi bi-tag me-1"></i>' + S.escapeHtml(x.type) + '</p><p class="text-muted mb-1"><i class="bi bi-geo-alt me-1"></i>' + S.escapeHtml(x.location) + '</p><p class="text-muted"><i class="bi bi-people me-1"></i>Capacity: ' + S.escapeHtml(x.capacity) + '</p><a class="btn btn-primary btn-sm ' + (x.status !== "Available" ? "disabled" : "") + '" href="booking.html?facility=' + encodeURIComponent(x.id) + '">Book Now</a></div></div></div>').join("") || '<div class="empty-state col-12">No facilities match the filters.</div>';
  }
  async function load() {
    grid.innerHTML = '<div class="loading col-12"><div class="spinner-border text-primary"></div></div>';
    try { facilities = await S.api("/api/resources"); render(); } catch (err) { grid.innerHTML = '<div class="empty-state col-12">' + S.escapeHtml(err.message) + '</div>'; S.toast(err.message, "danger"); }
  }
  ["facilitySearch", "typeFilter", "statusFilter"].forEach(id => document.getElementById(id).addEventListener("input", render));
  load();
})();
