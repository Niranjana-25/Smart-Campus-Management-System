# Smart Campus Frontend

## Run locally

From the repository root:

```powershell
python -m http.server 8080 --directory frontend
```

Open `http://localhost:8080/login.html`.

The static server is only for serving HTML/CSS/JS. It is not the Flask backend.

## Run with Docker

From the `frontend` directory:

```powershell
docker build -t smart-campus-frontend .
docker run --rm -p 8080:80 smart-campus-frontend
```

Open `http://localhost:8080/login.html`.

## API integration

`frontend/js/auth.js` contains the configurable API base URL:

```javascript
apiBaseUrl: localStorage.getItem("smartCampusApiBaseUrl") || "http://localhost:5000"
```

Set a different base URL from the browser console:

```javascript
localStorage.setItem("smartCampusApiBaseUrl", "http://localhost:5000");
location.reload();
```

The frontend sends JSON and bearer authorization when a token exists. It currently expects direct array responses for:

- `GET /api/resources`
- `GET /api/bookings/my`
- `GET /api/bookings`
- `GET /api/maintenance`

The exact response envelopes and field names must be confirmed with Member 2 before real integration. Update the frontend adapters only after that contract is confirmed. Do not treat an API failure as a successful save.

## Temporary mock UI testing

Mock mode is intentionally separate from API mode and is disabled by default. Enable it only for local UI testing:

```javascript
localStorage.setItem("smartCampusUseMockData", "true");
location.reload();
```

Disable it for real API testing:

```javascript
localStorage.setItem("smartCampusUseMockData", "false");
location.reload();
```

In mock mode, use an email containing `admin` to reach the administrator dashboard; other emails reach the student/staff dashboard. Mock login accepts any password of at least six characters. Mock registration succeeds.

## Test checklist

1. Register a student/staff account and verify role redirection.
2. Login and open the student dashboard.
3. Search/filter facilities and open the booking form.
4. Submit a booking and verify it appears in My Bookings.
5. Cancel a Pending booking.
6. Submit a maintenance complaint and verify it appears.
7. Login with an admin email and open the administrator dashboard.
8. Add/edit/delete a facility.
9. Approve/reject a Pending booking.
10. Update complaint status.
11. Test desktop, tablet and mobile widths.

For real API testing, set mock mode to false and confirm the Flask server and CORS configuration.
