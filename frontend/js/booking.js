(function () {
  "use strict";
  const S = window.SmartCampus;
  if (!S.protect("student")) return;
  const form = document.getElementById("bookingForm");
  const table = document.getElementById("myBookings");
  if (form) {
    const select = document.getElementById("facility_id");
    const preferred = new URLSearchParams(location.search).get("facility");
    S.api("/api/resources").then(list => {
      select.innerHTML += list.filter(x => x.status === "Available").map(x => '<option value="' + x.id + '">' + S.escapeHtml(x.name) + "</option>").join("");
      if (preferred) select.value = preferred;
    }).catch(err => S.toast(err.message, "danger"));
    document.getElementById("booking_date").min = new Date().toISOString().slice(0, 10);
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      if (data.end_time <= data.start_time) return S.toast("End time must be after start time.", "danger");
      const button = form.querySelector('[type="submit"]'); button.disabled = true;
      try {
        await S.api("/api/bookings", { method: "POST", body: JSON.stringify(data) });
        S.toast("Booking request submitted.", "success"); form.reset();
      } catch (err) { S.toast(err.message, "danger"); }
      button.disabled = false;
    });
  }
  if (table) {
    async function load() {
      try {
        const list = await S.api("/api/bookings/my");
        table.innerHTML = list.map(x => '<tr><td>' + x.id + '</td><td>' + S.escapeHtml(x.facility_name) + '</td><td>' + S.escapeHtml(x.booking_date) + '</td><td>' + S.escapeHtml(x.start_time) + "-" + S.escapeHtml(x.end_time) + '</td><td>' + S.escapeHtml(x.purpose) + '</td><td>' + S.statusBadge(x.status) + '</td><td>' + (x.status === "Pending" ? '<button class="btn btn-outline-danger btn-sm" data-cancel="' + x.id + '">Cancel</button>' : "-") + '</td></tr>').join("") || '<tr><td colspan="7" class="empty-state">No bookings yet.</td></tr>';
        table.querySelectorAll("[data-cancel]").forEach(b => b.addEventListener("click", async function () {
          if (!S.confirmAction("Cancel this booking request?")) return;
          try { await S.api("/api/bookings/" + b.dataset.cancel + "/cancel", { method: "PUT", body: "{}" }); S.toast("Booking cancelled.", "success"); load(); } catch (err) { S.toast(err.message, "danger"); }
        }));
      } catch (err) { table.innerHTML = '<tr><td colspan="7" class="empty-state">' + S.escapeHtml(err.message) + '</td></tr>'; S.toast(err.message, "danger"); }
    }
    load();
  }
})();
