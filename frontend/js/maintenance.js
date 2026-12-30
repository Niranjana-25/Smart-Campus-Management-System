(function () {
  "use strict";
  const S = window.SmartCampus;
  if (!S.protect("student")) return;
  const form = document.getElementById("maintenanceForm");
  const listHost = document.getElementById("maintenanceList");
  async function load() {
    if (!listHost) return;
    try {
      const list = await S.api("/api/maintenance");
      listHost.innerHTML = list.map(x => "<tr><td>" + x.id + "</td><td>" + S.escapeHtml(x.facility_name) + "</td><td>" + S.escapeHtml(x.title) + "</td><td>" + S.statusBadge(x.status) + "</td></tr>").join("") || '<tr><td colspan="4" class="empty-state">No complaints yet.</td></tr>';
    } catch (err) { S.toast(err.message, "danger"); }
  }
  if (form) {
    S.api("/api/resources").then(list => {
      document.getElementById("facility_id").innerHTML += list.map(x => '<option value="' + x.id + '">' + S.escapeHtml(x.name) + "</option>").join("");
    }).catch(err => S.toast(err.message, "danger"));
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      try { await S.api("/api/maintenance", { method: "POST", body: JSON.stringify(data) }); S.toast("Complaint submitted.", "success"); form.reset(); load(); } catch (err) { S.toast(err.message, "danger"); }
    });
  }
  load();
})();
