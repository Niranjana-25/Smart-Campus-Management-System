# Smart Campus Backend

## Setup

1. Install Python 3.10 or newer.
2. From this directory, run:
   ```powershell
   python -m venv .venv
   .venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   copy .env.example .env
   ```
3. Update `.env` with the MySQL credentials and database supplied by the database member.
4. Start the server:
   ```powershell
   python app.py
   ```

The backend is an API server and does not create or replace database tables. The
MySQL schema must already contain `users`, `resources`, `bookings`, `maintenance`,
and the conventional columns used by the models.

Send `Authorization: Bearer <access_token>` for protected endpoints.
