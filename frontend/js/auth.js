/* Smart Campus frontend core. Set localStorage.smartCampusUseMockData = "true"
   only for temporary local UI testing. API mode is the default. */
(function () {
  "use strict";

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
    const host = document.getElementById("toastHost") || document.body;
    const el = document.createElement("div");
    el.className = "alert alert-" + (type || "info") + " shadow position-fixed top-0 end-0 m-3";
    el.style.zIndex = "9999";
    el.textContent = message;
    host.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  function confirmAction(message) { return window.confirm(message); }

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

  function setupNav() {
    const user = currentUser();
    const name = document.getElementById("currentUserName");
    if (name && user) name.textContent = user.name || user.email || "User";
    document.querySelectorAll("[data-logout]").forEach(x => x.addEventListener("click", logout));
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
    currentUser,
    protect,
    logout,
    setupNav,
    statusBadge,
    escapeHtml,
    todayLocal
  };

  document.addEventListener("DOMContentLoaded", function () {
    setupNav();
    const loginForm = document.getElementById("loginForm");
    if (loginForm) loginForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(loginForm));
      try {
        const result = await api("/api/auth/login", { method: "POST", body: JSON.stringify(data) });
        const payload = unwrap(result);
        const token = payload.access_token || payload.token;
        const user = payload.user;
        if (!token || !user) throw new Error("Invalid login response from server.");
        sessionStorage.setItem("smartCampusToken", token);
        sessionStorage.setItem("smartCampusUser", JSON.stringify(user));
        location.href = isAdminRole(user.role) ? "admin/dashboard.html" : "student/dashboard.html";
      } catch (err) { toast(err.message, "danger"); }
    });
    const registerForm = document.getElementById("registerForm");
    if (registerForm) registerForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(registerForm));
      if (data.password !== data.confirm_password) return toast("Passwords do not match.", "danger");
      delete data.confirm_password;
      try {
        await api("/api/auth/register", { method: "POST", body: JSON.stringify(data) });
        toast("Registration successful. Please login.", "success");
        setTimeout(() => location.href = "login.html", 900);
      } catch (err) { toast(err.message, "danger"); }
    });
  });
})();
