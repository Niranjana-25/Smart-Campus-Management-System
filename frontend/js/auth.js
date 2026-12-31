/* Smart Campus frontend core. Set localStorage.smartCampusUseMockData = "true"
   only for temporary local UI testing. API mode is the default. */
(function () {
  "use strict";

  const THEME_KEY = "smartCampusTheme";

  function applyTheme(theme) {
    const resolved = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", resolved);
    localStorage.setItem(THEME_KEY, resolved);
    document.querySelectorAll("[data-theme-toggle]").forEach(btn => {
      const icon = btn.querySelector("i");
      if (icon) icon.className = resolved === "dark" ? "bi bi-sun-fill" : "bi bi-moon-stars-fill";
      btn.setAttribute("title", resolved === "dark" ? "Switch to light mode" : "Switch to dark mode");
      btn.setAttribute("aria-label", resolved === "dark" ? "Switch to light mode" : "Switch to dark mode");
    });
    window.dispatchEvent(new CustomEvent("smartcampus:theme", { detail: resolved }));
  }

  // Apply saved theme immediately to avoid flash
  applyTheme(localStorage.getItem(THEME_KEY) || "light");

  const config = {
    apiBaseUrl: localStorage.getItem("smartCampusApiBaseUrl") || "http://localhost:5000",
    useMockData: localStorage.getItem("smartCampusUseMockData") === "true"
  };

  const mock = {
    facilities: [
      { id: 1, facility_name: "A-101 Classroom", facility_type: "Classroom", location: "Academic Block A", capacity: 60, availability_status: "Available" },
      { id: 2, facility_name: "CSE Computer Lab", facility_type: "Computer Laboratory", location: "CSE Block", capacity: 40, availability_status: "Available" },
      { id: 3, facility_name: "Science Lab 1", facility_type: "Science Laboratory", location: "Science Block", capacity: 30, availability_status: "Maintenance" },
      { id: 4, facility_name: "Main Seminar Hall", facility_type: "Seminar Hall", location: "Central Block", capacity: 180, availability_status: "Available" },
      { id: 5, facility_name: "Conference Room 2", facility_type: "Conference Room", location: "Admin Block", capacity: 25, availability_status: "Unavailable" }
    ],
    bookings: [
      { id: 101, user_name: "Niranjana S", resource_id: 1, facility_name: "A-101 Classroom", booking_date: "2026-12-31", start_time: "10:00", end_time: "12:00", purpose: "Project presentation", status: "Pending" },
      { id: 102, user_name: "Niranjana S", resource_id: 4, facility_name: "Main Seminar Hall", booking_date: "2026-12-28", start_time: "14:00", end_time: "16:00", purpose: "Guest lecture", status: "Approved" },
      { id: 103, user_name: "Arjun K", resource_id: 2, facility_name: "CSE Computer Lab", booking_date: "2026-12-27", start_time: "09:00", end_time: "11:00", purpose: "Programming workshop", status: "Rejected" }
    ],
    maintenance: [
      { id: 201, submitted_by: "Niranjana S", resource_id: 3, facility_name: "Science Lab 1", complaint_title: "Broken bench", complaint_description: "Third bench is unstable.", complaint_date: "2026-12-29", status: "Open" },
      { id: 202, submitted_by: "Arjun K", resource_id: 2, facility_name: "CSE Computer Lab", complaint_title: "Network issue", complaint_description: "Systems 12-15 cannot connect.", complaint_date: "2026-12-28", status: "In Progress" }
    ]
  };

  function response(payload, status) {
    return Promise.resolve({ ok: (status || 200) < 400, status: status || 200, json: () => Promise.resolve(payload) });
  }

  function ok(message, data, status) {
    return response({ success: true, message: message, data: data }, status || 200);
  }

  function mockRequest(method, path, body) {
    const id = Number((path.match(/\/(\d+)/) || [])[1]);
    if (path === "/api/resources" && method === "GET") return ok("Facilities retrieved", { resources: mock.facilities });
    if (path === "/api/resources" && method === "POST") {
      const item = Object.assign({ id: Date.now(), availability_status: "Available" }, body);
      mock.facilities.push(item);
      return ok("Facility added", { resource_id: item.id, resource: item }, 201);
    }
    if (path.indexOf("/api/resources/") === 0 && method === "PUT") {
      const i = mock.facilities.findIndex(x => x.id === id);
      if (i < 0) return response({ success: false, message: "Facility not found" }, 404);
      mock.facilities[i] = Object.assign(mock.facilities[i], body);
      return ok("Facility updated", { resource: mock.facilities[i] });
    }
    if (path.indexOf("/api/resources/") === 0 && method === "DELETE") {
      mock.facilities = mock.facilities.filter(x => x.id !== id);
      return ok("Deleted");
    }
    if (path === "/api/bookings/my" && method === "GET") return ok("Bookings retrieved", { bookings: mock.bookings.filter(x => x.user_name === "Niranjana S") });
    if (path === "/api/bookings" && method === "GET") return ok("Bookings retrieved", { bookings: mock.bookings });
    if (path === "/api/bookings" && method === "POST") {
      const facility = mock.facilities.find(x => x.id === Number(body.resource_id));
      const item = Object.assign({ id: Date.now(), user_name: "Niranjana S", facility_name: facility ? facility.facility_name : "", status: "Pending" }, body);
      mock.bookings.push(item);
      return ok("Booking request submitted", { booking_id: item.id, status: "Pending" }, 201);
    }
    if (path.indexOf("/api/bookings/") === 0 && method === "PUT") {
      const i = mock.bookings.findIndex(x => x.id === id);
      if (i < 0) return response({ success: false, message: "Booking not found" }, 404);
      if (path.endsWith("/approve")) mock.bookings[i].status = "Approved";
      if (path.endsWith("/reject")) mock.bookings[i].status = "Rejected";
      if (path.endsWith("/cancel")) mock.bookings[i].status = "Cancelled";
      return ok("Booking updated", { booking_id: id, status: mock.bookings[i].status });
    }
    if (path === "/api/maintenance" && method === "GET") return ok("Complaints retrieved", { complaints: mock.maintenance });
    if (path === "/api/maintenance" && method === "POST") {
      const facility = mock.facilities.find(x => x.id === Number(body.resource_id));
      const item = {
        id: Date.now(),
        submitted_by: "Niranjana S",
        resource_id: Number(body.resource_id),
        facility_name: facility ? facility.facility_name : "",
        complaint_title: body.title || body.complaint_title || "",
        complaint_description: body.description || body.complaint_description || "",
        complaint_date: new Date().toISOString().slice(0, 10),
        status: "Open"
      };
      mock.maintenance.push(item);
      return ok("Complaint submitted", { complaint_id: item.id, status: "Open" }, 201);
    }
    if (path.indexOf("/api/maintenance/") === 0 && method === "PUT") {
      const i = mock.maintenance.findIndex(x => x.id === id);
      if (i < 0) return response({ success: false, message: "Complaint not found" }, 404);
      mock.maintenance[i].status = body.status;
      return ok("Status updated", { complaint_id: id, status: body.status });
    }
    if (path === "/api/admin/dashboard" && method === "GET") {
      return ok("Dashboard statistics retrieved", {
        statistics: {
          total_facilities: mock.facilities.length,
          total_bookings: mock.bookings.length,
          pending_bookings: mock.bookings.filter(x => x.status === "Pending").length,
          approved_bookings: mock.bookings.filter(x => x.status === "Approved").length,
          rejected_bookings: mock.bookings.filter(x => x.status === "Rejected").length,
          total_maintenance_complaints: mock.maintenance.length,
          open_complaints: mock.maintenance.filter(x => x.status === "Open").length,
          in_progress_complaints: mock.maintenance.filter(x => x.status === "In Progress").length,
          resolved_complaints: mock.maintenance.filter(x => x.status === "Resolved").length
        }
      });
    }
    if (path === "/api/admin/usage-reports" && method === "GET") {
      return ok("Facility usage report retrieved", {
        usage_reports: mock.facilities.map(f => ({
          id: f.id,
          facility_name: f.facility_name,
          facility_type: f.facility_type,
          location: f.location,
          booking_count: mock.bookings.filter(b => b.resource_id === f.id).length,
          approved_count: mock.bookings.filter(b => b.resource_id === f.id && b.status === "Approved").length,
          pending_count: mock.bookings.filter(b => b.resource_id === f.id && b.status === "Pending").length
        }))
      });
    }
    if (path === "/api/public/overview" && method === "GET") {
      return ok("Overview", {
        statistics: {
          total_facilities: mock.facilities.length,
          available_facilities: mock.facilities.filter(x => x.availability_status === "Available").length,
          approved_bookings: mock.bookings.filter(x => x.status === "Approved").length,
          resolved_issues: mock.maintenance.filter(x => x.status === "Resolved").length
        },
        facilities: mock.facilities.slice(0, 6)
      });
    }
    if (path === "/api/auth/login" && method === "POST") {
      const isAdmin = (body.email || "").toLowerCase().indexOf("admin") >= 0;
      return ok("Login successful", {
        access_token: "mock-token",
        user: { id: 1, name: (body.email || "user").split("@")[0], email: body.email, role: isAdmin ? "Admin" : "Student" }
      });
    }
    if (path === "/api/auth/register" && method === "POST") return ok("Registration successful", { user: body }, 201);
    if (path === "/api/auth/logout" && method === "POST") return ok("Logged out successfully");
    return response({ success: false, message: "Mock endpoint unavailable" }, 404);
  }

  function unwrap(payload, key) {
    if (payload && payload.data && typeof payload.data === "object") {
      if (key && payload.data[key] !== undefined) return payload.data[key];
      return payload.data;
    }
    return payload;
  }

  function isAdminRole(role) {
    return String(role || "").toLowerCase() === "admin";
  }

  function isStudentPortalRole(role) {
    const r = String(role || "").toLowerCase();
    return r === "student" || r === "staff";
  }

  function ensureBootstrap() {
    if (typeof window.bootstrap !== "undefined") return Promise.resolve(window.bootstrap);
    return new Promise((resolve) => {
      const existing = document.querySelector('script[src*="bootstrap.bundle"]');
      if (existing) {
        existing.addEventListener("load", () => resolve(window.bootstrap));
        return;
      }
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js";
      s.onload = () => resolve(window.bootstrap);
      s.onerror = () => resolve(null);
      document.head.appendChild(s);
    });
  }

  async function api(path, options) {
    options = options || {};
    const method = options.method || "GET";
    const body = options.body ? JSON.parse(options.body) : null;
    if (config.useMockData) {
      const mocked = await mockRequest(method, path, body);
      const payload = await mocked.json();
      if (!mocked.ok || payload.success === false) throw new Error(payload.message || "Mock request failed");
      return payload;
    }
    const token = sessionStorage.getItem("smartCampusToken");
    const headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
    if (token) headers.Authorization = "Bearer " + token;
    let result;
    try {
      result = await fetch(config.apiBaseUrl + path, Object.assign({}, options, { method, headers }));
    } catch (_) {
      throw new Error("Cannot reach the backend. Check the API base URL and server.");
    }
    let payload = {};
    try { payload = await result.json(); } catch (_) { payload = { message: result.statusText || "Invalid server response" }; }
    if (!result.ok || payload.success === false) {
      if (result.status === 401 && path.indexOf("/api/auth/login") !== 0 && token) {
        sessionStorage.clear();
        if (!/login\.html$/i.test(location.pathname)) {
          location.href = "../login.html";
        }
      }
      throw new Error(payload.message || payload.error || "Request failed (" + result.status + ")");
    }
    return payload;
  }

  function toast(message, type) {
    let host = document.getElementById("toastHost");
    if (!host) {
      host = document.createElement("div");
      host.id = "toastHost";
      document.body.appendChild(host);
    }
    const kind = type || "info";
    const icons = {
      success: "bi-check-circle-fill",
      danger: "bi-exclamation-octagon-fill",
      warning: "bi-exclamation-triangle-fill",
      info: "bi-info-circle-fill"
    };
    const el = document.createElement("div");
    el.className = "sc-toast sc-toast-" + kind;
    el.setAttribute("role", "alert");
    el.innerHTML =
      '<i class="bi ' + (icons[kind] || icons.info) + ' sc-toast-icon"></i>' +
      '<div class="flex-grow-1 small fw-medium">' + escapeHtml(message) + "</div>" +
      '<button type="button" class="btn-close btn-sm" aria-label="Close"></button>';
    const remove = () => {
      el.classList.add("hide");
      setTimeout(() => el.remove(), 220);
    };
    el.querySelector(".btn-close").addEventListener("click", remove);
    host.appendChild(el);
    setTimeout(remove, 3800);
  }

  async function confirmAction(message, title, confirmLabel, variant) {
    const bs = await ensureBootstrap();
    if (!bs || !bs.Modal) return window.confirm(message);
    return new Promise((resolve) => {
      const existing = document.getElementById("scConfirmModal");
      if (existing) existing.remove();
      const wrap = document.createElement("div");
      wrap.innerHTML =
        '<div class="modal fade" id="scConfirmModal" tabindex="-1" aria-hidden="true">' +
          '<div class="modal-dialog modal-dialog-centered modal-sm">' +
            '<div class="modal-content border-0 shadow-lg" style="border-radius:1rem;">' +
              '<div class="modal-header border-0 pb-0">' +
                '<h6 class="modal-title fw-bold">' + escapeHtml(title || "Please Confirm") + '</h6>' +
                '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>' +
              '</div>' +
              '<div class="modal-body text-muted small pt-2">' + escapeHtml(message) + '</div>' +
              '<div class="modal-footer border-0 pt-0">' +
                '<button type="button" class="btn btn-outline-secondary btn-sm" data-bs-dismiss="modal">Cancel</button>' +
                '<button type="button" class="btn btn-' + escapeHtml(variant || "primary") + ' btn-sm" data-confirm-ok>' + escapeHtml(confirmLabel || "Confirm") + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      const modalEl = wrap.firstChild;
      document.body.appendChild(modalEl);
      const modal = new bs.Modal(modalEl);
      let decided = false;
      modalEl.querySelector("[data-confirm-ok]").addEventListener("click", () => {
        decided = true;
        modal.hide();
      });
      modalEl.addEventListener("hidden.bs.modal", () => {
        modalEl.remove();
        resolve(decided);
      });
      modal.show();
    });
  }

  function skeletonCards(count, colClass) {
    let html = "";
    for (let i = 0; i < count; i++) {
      html += '<div class="' + (colClass || "col-sm-6 col-xl-3") + '"><div class="card stat-card"><div class="card-body d-flex align-items-center gap-3"><div class="skeleton" style="width:50px;height:50px;border-radius:.85rem;flex-shrink:0;"></div><div class="flex-grow-1"><div class="skeleton skeleton-title mb-2"></div><div class="skeleton skeleton-line mb-0" style="width:75%;"></div></div></div></div></div>';
    }
    return html;
  }

  function skeletonRows(rows, cols) {
    let html = "";
    for (let r = 0; r < rows; r++) {
      html += "<tr>";
      for (let c = 0; c < cols; c++) {
        html += '<td><div class="skeleton skeleton-line mb-0" style="width:' + (55 + ((r + c) % 3) * 15) + '%;"></div></td>';
      }
      html += "</tr>";
    }
    return html;
  }

  function currentUser() {
    try { return JSON.parse(sessionStorage.getItem("smartCampusUser") || "null"); } catch (_) { return null; }
  }

  function protect(portal) {
    const user = currentUser();
    if (!user || !sessionStorage.getItem("smartCampusToken")) {
      location.href = "../login.html";
      return false;
    }
    if (portal === "admin" && !isAdminRole(user.role)) {
      location.href = "../student/dashboard.html";
      return false;
    }
    if (portal === "student" && !isStudentPortalRole(user.role)) {
      location.href = "../admin/dashboard.html";
      return false;
    }
    return true;
  }

  async function logout() {
    try {
      if (sessionStorage.getItem("smartCampusToken")) {
        await api("/api/auth/logout", { method: "POST" });
      }
    } catch (_) { /* ignore logout error and clear local session */ }
    sessionStorage.clear();
    location.href = "../login.html";
  }

  function setupThemeToggle() {
    document.querySelectorAll("[data-theme-toggle]").forEach(btn => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = "1";
      btn.addEventListener("click", () => {
        const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        applyTheme(next);
      });
    });
    const topbarRight = document.querySelector(".topbar .ms-auto");
    if (topbarRight && !topbarRight.querySelector("[data-theme-toggle]")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "theme-toggle me-2";
      btn.setAttribute("data-theme-toggle", "");
      btn.innerHTML = '<i class="bi bi-moon-stars-fill"></i>';
      topbarRight.insertBefore(btn, topbarRight.firstChild);
      btn.addEventListener("click", () => {
        const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        applyTheme(next);
      });
    }
    applyTheme(document.documentElement.getAttribute("data-theme") || "light");
  }

  function setupMobileNav() {
    const sidebar = document.querySelector(".sidebar");
    const topbar = document.querySelector(".topbar");
    if (!sidebar || !topbar || document.getElementById("scMobileDrawer")) return;

    const brand = topbar.querySelector(".navbar-brand");
    const menuBtn = document.createElement("button");
    menuBtn.type = "button";
    menuBtn.className = "mobile-menu-btn me-2";
    menuBtn.setAttribute("aria-label", "Open navigation menu");
    menuBtn.innerHTML = '<i class="bi bi-list fs-5"></i>';
    topbar.insertBefore(menuBtn, brand || topbar.firstChild);

    const links = Array.from(sidebar.querySelectorAll(".nav-link")).map(a => a.outerHTML).join("");
    const user = currentUser();
    const drawerWrap = document.createElement("div");
    drawerWrap.innerHTML =
      '<div class="offcanvas offcanvas-start sc-offcanvas" tabindex="-1" id="scMobileDrawer" aria-label="Navigation menu">' +
        '<div class="offcanvas-header border-bottom border-light border-opacity-10">' +
          '<h5 class="offcanvas-title fw-bold mb-0"><i class="bi bi-building-fill-check me-2 text-info"></i>Smart Campus</h5>' +
          '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="offcanvas" aria-label="Close"></button>' +
        '</div>' +
        '<div class="offcanvas-body d-flex flex-column">' +
          '<nav class="nav flex-column flex-grow-1">' + links + '</nav>' +
          (user ? '<div class="pt-3 border-top border-light border-opacity-10 small text-white-50 mb-2"><i class="bi bi-person-circle me-1"></i>' + escapeHtml(user.name || user.email) + ' (' + escapeHtml(user.role) + ')</div>' : '') +
          '<button class="btn btn-outline-light btn-sm w-100" data-logout><i class="bi bi-box-arrow-right me-1"></i>Logout</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(drawerWrap.firstChild);
    const drawerEl = document.getElementById("scMobileDrawer");
    drawerEl.querySelectorAll("[data-logout]").forEach(x => x.addEventListener("click", logout));

    menuBtn.addEventListener("click", async () => {
      const bs = await ensureBootstrap();
      if (bs && bs.Offcanvas) bs.Offcanvas.getOrCreateInstance(drawerEl).show();
    });
  }

  function setupPasswordToggles() {
    document.querySelectorAll("[data-toggle-password]").forEach(btn => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = "1";
      btn.addEventListener("click", () => {
        const input = document.getElementById(btn.dataset.togglePassword);
        if (!input) return;
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.innerHTML = show ? '<i class="bi bi-eye-slash"></i>' : '<i class="bi bi-eye"></i>';
        btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
      });
    });
  }

  function showInlineAlert(form, message, type) {
    let el = form.querySelector(".inline-alert");
    if (!el) {
      el = document.createElement("div");
      form.insertBefore(el, form.firstChild);
    }
    el.className = "alert alert-" + (type || "danger") + " inline-alert show";
    el.innerHTML = '<i class="bi ' + (type === "success" ? "bi-check-circle-fill" : "bi-exclamation-circle-fill") + '"></i><span>' + escapeHtml(message) + "</span>";
  }

  function clearInlineAlert(form) {
    const el = form.querySelector(".inline-alert");
    if (el) el.classList.remove("show");
  }

  function setupNav() {
    const user = currentUser();
    const name = document.getElementById("currentUserName");
    if (name && user) name.textContent = user.name || user.email || "User";
    document.querySelectorAll("[data-logout]").forEach(x => x.addEventListener("click", logout));
    setupThemeToggle();
    setupMobileNav();
    setupPasswordToggles();
  }

  function statusBadge(status) {
    const map = { Pending: "warning", Approved: "success", Rejected: "danger", Cancelled: "secondary", Open: "danger", "In Progress": "warning", Resolved: "success", Available: "success", Maintenance: "warning", Unavailable: "secondary" };
    return '<span class="badge bg-' + (map[status] || "secondary") + '">' + (status || "Unknown") + "</span>";
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function todayLocal() {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 10);
  }

  window.SmartCampus = {
    config,
    api,
    unwrap,
    isAdminRole,
    toast,
    confirmAction,
    skeletonCards,
    skeletonRows,
    currentUser,
    protect,
    logout,
    setupNav,
    applyTheme,
    statusBadge,
    escapeHtml,
    todayLocal
  };

  document.addEventListener("DOMContentLoaded", function () {
    setupNav();
    const loginForm = document.getElementById("loginForm");
    if (loginForm) loginForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      clearInlineAlert(loginForm);
      const data = Object.fromEntries(new FormData(loginForm));
      if (!data.email || !data.email.includes("@")) {
        return showInlineAlert(loginForm, "Please enter a valid email address.", "danger");
      }
      const btn = loginForm.querySelector('[type="submit"]');
      const prev = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Signing in...';
      try {
        const result = await api("/api/auth/login", { method: "POST", body: JSON.stringify(data) });
        const payload = unwrap(result);
        const token = payload.access_token || payload.token;
        const user = payload.user;
        if (!token || !user) throw new Error("Invalid login response from server.");
        sessionStorage.setItem("smartCampusToken", token);
        sessionStorage.setItem("smartCampusUser", JSON.stringify(user));
        location.href = isAdminRole(user.role) ? "admin/dashboard.html" : "student/dashboard.html";
      } catch (err) {
        showInlineAlert(loginForm, err.message, "danger");
        toast(err.message, "danger");
        btn.disabled = false;
        btn.innerHTML = prev;
      }
    });

    const registerForm = document.getElementById("registerForm");
    if (registerForm) registerForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      clearInlineAlert(registerForm);
      const data = Object.fromEntries(new FormData(registerForm));
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test((data.email || "").trim())) {
        return showInlineAlert(registerForm, "Enter a valid email address (e.g. name@example.com).", "danger");
      }
      if ((data.password || "").length < 8) {
        return showInlineAlert(registerForm, "Password must be at least 8 characters long.", "danger");
      }
      if (data.password !== data.confirm_password) {
        return showInlineAlert(registerForm, "Passwords do not match.", "danger");
      }
      delete data.confirm_password;
      const btn = registerForm.querySelector('[type="submit"]');
      const prev = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Creating account...';
      try {
        await api("/api/auth/register", { method: "POST", body: JSON.stringify(data) });
        showInlineAlert(registerForm, "Account created! Redirecting to sign in...", "success");
        toast("Registration successful. Please login.", "success");
        setTimeout(() => location.href = "login.html", 900);
      } catch (err) {
        showInlineAlert(registerForm, err.message, "danger");
        toast(err.message, "danger");
        btn.disabled = false;
        btn.innerHTML = prev;
      }
    });
  });
})();
