(function () {
  "use strict";
  const S = window.SmartCampus;
  if (!S.protect("student")) return;
  const form = document.getElementById("maintenanceForm");
  const listHost = document.getElementById("maintenanceList");
  if (listHost) listHost.innerHTML = S.skeletonRows(3, 4);
  async function load() {
    if (!listHost) return;
    try {
      const res = await S.api("/api/maintenance");
      const list = S.unwrap(res, "complaints") || [];
      listHost.innerHTML = list.map(x => "<tr><td>" + x.id + "</td><td class='fw-medium'>" + S.escapeHtml(x.facility_name) + "</td><td>" + S.escapeHtml(x.complaint_title) + "</td><td>" + S.statusBadge(x.status) + "</td></tr>").join("") || '<tr><td colspan="4" class="empty-state">No complaints yet.</td></tr>';
    } catch (err) { S.toast(err.message, "danger"); }
  }
  if (form) {
    S.api("/api/resources").then(res => {
      const list = S.unwrap(res, "resources") || [];
      document.getElementById("facility_id").innerHTML += list.map(x => '<option value="' + x.id + '">' + S.escapeHtml(x.facility_name) + "</option>").join("");
    }).catch(err => S.toast(err.message, "danger"));
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const raw = Object.fromEntries(new FormData(form));
      const payload = {
        resource_id: Number(raw.facility_id),
        title: raw.title,
        description: raw.description
      };
      try {
        await S.api("/api/maintenance", { method: "POST", body: JSON.stringify(payload) });
        S.toast("Complaint submitted.", "success");
        form.reset();
        load();
      } catch (err) { S.toast(err.message, "danger"); }
    });
  }
  load();
})();
