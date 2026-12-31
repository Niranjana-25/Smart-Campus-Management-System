(function () {
  "use strict";
  const S = window.SmartCampus;
  if (!S.protect("admin")) return;
  const stats = document.getElementById("adminStats");
  const facilityTable = document.getElementById("facilityTable");
  const bookingTable = document.getElementById("adminBookingTable");
  const maintenanceTable = document.getElementById("adminMaintenanceTable");

  if (stats) {
    stats.innerHTML = S.skeletonCards(5, "col-sm-6 col-xl");
    const usageOverview = document.getElementById("usageOverview");
    if (usageOverview) usageOverview.innerHTML = '<div class="skeleton skeleton-line"></div><div class="skeleton skeleton-line" style="width:80%;"></div>';

    let chartInstances = [];
    let cached = null;

    function chartTheme() {
      const dark = document.documentElement.getAttribute("data-theme") === "dark";
      return {
        text: dark ? "#cbd5e1" : "#475467",
        grid: dark ? "rgba(148,163,184,0.16)" : "rgba(15,23,42,0.08)",
        accent: dark ? "#38bdf8" : "#1261a0",
        accentFill: dark ? "rgba(56,189,248,0.18)" : "rgba(18,97,160,0.14)"
      };
    }

    function renderCharts() {
      if (!cached || typeof window.Chart === "undefined") return;
      chartInstances.forEach(c => c.destroy());
      chartInstances = [];
      const t = chartTheme();
      const { s, reports, bookings } = cached;

      // 1. Bookings Trend (By Date)
      const byDate = {};
      bookings.forEach(b => {
        const d = b.booking_date || "Unknown";
        byDate[d] = (byDate[d] || 0) + 1;
      });
      const dates = Object.keys(byDate).sort();
      const trendEl = document.getElementById("bookingsTrendChart");
      if (trendEl) {
        chartInstances.push(new Chart(trendEl, {
          type: "line",
          data: {
            labels: dates.length ? dates : ["No Data"],
            datasets: [{
              label: "Bookings",
              data: dates.length ? dates.map(d => byDate[d]) : [0],
              borderColor: t.accent,
              backgroundColor: t.accentFill,
              fill: true,
              tension: 0.35,
              borderWidth: 2.5,
              pointRadius: 4
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { ticks: { color: t.text }, grid: { color: t.grid } },
              y: { beginAtZero: true, ticks: { color: t.text, precision: 0 }, grid: { color: t.grid } }
            }
          }
        }));
      }

      // 2. Maintenance Status Breakdown (Doughnut)
      const mEl = document.getElementById("maintenanceChart");
      if (mEl) {
        chartInstances.push(new Chart(mEl, {
          type: "doughnut",
          data: {
            labels: ["Open", "In Progress", "Resolved"],
            datasets: [{
              data: [
                s.open_complaints || 0,
                s.in_progress_complaints || 0,
                s.resolved_complaints || 0
              ],
              backgroundColor: ["#ef4444", "#f59e0b", "#22c55e"],
              borderWidth: 0
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "66%",
            plugins: {
              legend: { position: "bottom", labels: { color: t.text, padding: 14 } }
            }
          }
        }));
      }

      // 3. Top-Used Facilities (Horizontal Bar from real /api/admin/usage-reports)
      const top = reports.slice(0, 6);
      const uEl = document.getElementById("usageChart");
      if (uEl) {
        chartInstances.push(new Chart(uEl, {
          type: "bar",
          data: {
            labels: top.map(r => r.facility_name),
            datasets: [
              { label: "Approved", data: top.map(r => Number(r.approved_count || 0)), backgroundColor: "#22c55e", borderRadius: 6 },
              { label: "Pending", data: top.map(r => Number(r.pending_count || 0)), backgroundColor: "#f59e0b", borderRadius: 6 }
            ]
          },
          options: {
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: "bottom", labels: { color: t.text } } },
            scales: {
              x: { stacked: true, beginAtZero: true, ticks: { color: t.text, precision: 0 }, grid: { color: t.grid } },
              y: { stacked: true, ticks: { color: t.text }, grid: { display: false } }
            }
          }
        }));
      }
    }

    window.addEventListener("smartcampus:theme", renderCharts);

    Promise.all([
      S.api("/api/admin/dashboard"),
      S.api("/api/admin/usage-reports"),
      S.api("/api/bookings")
    ]).then(([dashRes, repRes, bookRes]) => {
      const s = S.unwrap(dashRes, "statistics") || {};
      const reports = S.unwrap(repRes, "usage_reports") || [];
      const bookings = S.unwrap(bookRes, "bookings") || [];
      cached = { s, reports, bookings };

      const values = [
        s.total_facilities || 0,
        s.total_bookings || 0,
        s.pending_bookings || 0,
        s.approved_bookings || 0,
        s.total_maintenance_complaints || 0
      ];
      const labels = ["Total Facilities", "Booking Requests", "Pending Requests", "Approved Bookings", "Maintenance"];
      const icons = ["bi-buildings", "bi-calendar-check", "bi-hourglass", "bi-check-circle", "bi-tools"];
      stats.innerHTML = values.map((v, i) => '<div class="col-sm-6 col-xl"><div class="card stat-card"><div class="card-body d-flex align-items-center"><div class="stat-icon me-3"><i class="bi ' + icons[i] + '"></i></div><div><h3 class="mb-0 fw-bold">' + v + '</h3><small class="text-muted">' + labels[i] + '</small></div></div></div></div>').join("");

      const maxCount = Math.max(1, ...reports.map(r => Number(r.booking_count || 0)));
      if (usageOverview) {
        usageOverview.innerHTML = reports.map(r => {
          const total = Number(r.booking_count || 0);
          const approved = Number(r.approved_count || 0);
          const pct = Math.round((total / maxCount) * 100);
          return '<div class="mb-2"><div class="d-flex justify-content-between small"><span class="fw-medium">' + S.escapeHtml(r.facility_name) + '</span><span class="text-muted">' + total + ' booking' + (total === 1 ? '' : 's') + ' (' + approved + ' approved)</span></div><div class="usage-bar"><div style="width:' + pct + '%"></div></div></div>';
        }).join("") || '<div class="empty-state py-3">No facility usage recorded yet.</div>';
      }

      renderCharts();
    }).catch(err => S.toast(err.message, "danger"));
  }

  if (facilityTable) {
    let facilities = [];
    facilityTable.innerHTML = S.skeletonRows(4, 7);
    function render() {
      const q = document.getElementById("facilitySearch").value.toLowerCase();
      const t = document.getElementById("facilityTypeFilter").value;
      facilityTable.innerHTML = facilities.filter(x =>
        (!q || ((x.facility_name || "") + " " + (x.location || "")).toLowerCase().indexOf(q) >= 0) &&
        (!t || x.facility_type === t)
      ).map(x => '<tr><td>' + x.id + '</td><td class="fw-medium">' + S.escapeHtml(x.facility_name) + '</td><td>' + S.escapeHtml(x.facility_type) + '</td><td>' + S.escapeHtml(x.location) + '</td><td>' + S.escapeHtml(x.capacity) + '</td><td>' + S.statusBadge(x.availability_status) + '</td><td><button class="btn btn-outline-primary btn-sm me-1" data-edit="' + x.id + '"><i class="bi bi-pencil"></i></button><button class="btn btn-outline-danger btn-sm" data-delete="' + x.id + '"><i class="bi bi-trash"></i></button></td></tr>').join("") || '<tr><td colspan="7" class="empty-state">No facilities found.</td></tr>';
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
      if (!(await S.confirmAction("Delete this facility permanently? Related bookings/complaints may prevent deletion.", "Delete Facility", "Delete", "danger"))) return;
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
    bookingTable.innerHTML = S.skeletonRows(4, 8);
    function render() {
      const f = document.getElementById("bookingStatusFilter").value;
      bookingTable.innerHTML = bookings.filter(x => !f || x.status === f).map(x => '<tr><td>' + x.id + '</td><td>' + S.escapeHtml(x.user_name) + '</td><td class="fw-medium">' + S.escapeHtml(x.facility_name) + '</td><td>' + S.escapeHtml(x.booking_date) + '</td><td>' + S.escapeHtml(x.start_time) + '-' + S.escapeHtml(x.end_time) + '</td><td>' + S.escapeHtml(x.purpose) + '</td><td>' + S.statusBadge(x.status) + '</td><td>' + (x.status === "Pending" ? '<button class="btn btn-success btn-sm me-1" data-approve="' + x.id + '">Approve</button><button class="btn btn-danger btn-sm" data-reject="' + x.id + '">Reject</button>' : "-") + '</td></tr>').join("") || '<tr><td colspan="8" class="empty-state">No bookings.</td></tr>';
      bookingTable.querySelectorAll("[data-approve]").forEach(b => b.onclick = () => change(b.dataset.approve, "approve"));
      bookingTable.querySelectorAll("[data-reject]").forEach(b => b.onclick = () => change(b.dataset.reject, "reject"));
    }
    async function change(id, action) {
      const isApprove = action === "approve";
      if (!(await S.confirmAction(isApprove ? "Approve this booking request?" : "Reject this booking request?", isApprove ? "Approve Booking" : "Reject Booking", isApprove ? "Approve" : "Reject", isApprove ? "success" : "danger"))) return;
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
    maintenanceTable.innerHTML = S.skeletonRows(4, 8);
    function render() {
      const f = document.getElementById("maintenanceStatusFilter").value;
      maintenanceTable.innerHTML = complaints.filter(x => !f || x.status === f).map(x => '<tr><td>' + x.id + '</td><td>' + S.escapeHtml(x.submitted_by) + '</td><td class="fw-medium">' + S.escapeHtml(x.facility_name) + '</td><td>' + S.escapeHtml(x.complaint_title) + '</td><td>' + S.escapeHtml(x.complaint_description) + '</td><td>' + S.escapeHtml(x.complaint_date) + '</td><td>' + S.statusBadge(x.status) + '</td><td><select class="form-select form-select-sm" data-status="' + x.id + '"><option>Open</option><option>In Progress</option><option>Resolved</option></select></td></tr>').join("") || '<tr><td colspan="8" class="empty-state">No complaints.</td></tr>';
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
