(function () {
  "use strict";
  const S = window.SmartCampus;
  if (!S.protect("student")) return;
  const form = document.getElementById("bookingForm");
  const table = document.getElementById("myBookings");
  if (form) {
    const select = document.getElementById("facility_id");
    const preferred = new URLSearchParams(location.search).get("facility");
    S.api("/api/resources").then(res => {
      const list = S.unwrap(res, "resources") || [];
      select.innerHTML += list.filter(x => x.availability_status === "Available").map(x => '<option value="' + x.id + '">' + S.escapeHtml(x.facility_name) + "</option>").join("");
      if (preferred) select.value = preferred;
    }).catch(err => S.toast(err.message, "danger"));
    document.getElementById("booking_date").min = S.todayLocal();
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const raw = Object.fromEntries(new FormData(form));
      if (raw.end_time <= raw.start_time) return S.toast("End time must be after start time.", "danger");
      const payload = {
        resource_id: Number(raw.facility_id),
        booking_date: raw.booking_date,
        start_time: raw.start_time,
        end_time: raw.end_time,
        purpose: raw.purpose
      };
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      try {
        await S.api("/api/bookings", { method: "POST", body: JSON.stringify(payload) });
        S.toast("Booking request submitted.", "success");
        form.reset();
      } catch (err) { S.toast(err.message, "danger"); }
      button.disabled = false;
    });
  }
  if (table) {
    table.innerHTML = S.skeletonRows(4, 7);
    async function load() {
      try {
        const res = await S.api("/api/bookings/my");
        const list = S.unwrap(res, "bookings") || [];
        table.innerHTML = list.map(x => '<tr><td>' + x.id + '</td><td class="fw-medium">' + S.escapeHtml(x.facility_name) + '</td><td>' + S.escapeHtml(x.booking_date) + '</td><td>' + S.escapeHtml(x.start_time) + "-" + S.escapeHtml(x.end_time) + '</td><td>' + S.escapeHtml(x.purpose) + '</td><td>' + S.statusBadge(x.status) + '</td><td>' + (x.status === "Pending" || x.status === "Approved" ? '<button class="btn btn-outline-danger btn-sm" data-cancel="' + x.id + '">Cancel</button>' : "-") + '</td></tr>').join("") || '<tr><td colspan="7" class="empty-state">No bookings yet.</td></tr>';
        table.querySelectorAll("[data-cancel]").forEach(b => b.addEventListener("click", async function () {
          if (!(await S.confirmAction("Cancel this booking request?", "Cancel Booking", "Yes, Cancel", "danger"))) return;
          try {
            await S.api("/api/bookings/" + b.dataset.cancel + "/cancel", { method: "PUT", body: "{}" });
            S.toast("Booking cancelled.", "success");
            load();
          } catch (err) { S.toast(err.message, "danger"); }
        }));
      } catch (err) {
        table.innerHTML = '<tr><td colspan="7" class="empty-state">' + S.escapeHtml(err.message) + '</td></tr>';
        S.toast(err.message, "danger");
      }
    }
    load();
  }
})();
