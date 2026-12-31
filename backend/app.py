import os

from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from werkzeug.exceptions import HTTPException

from config import Config
from routes.auth_routes import auth_bp
from routes.resource_routes import resource_bp
from routes.booking_routes import booking_bp
from routes.maintenance_routes import maintenance_bp
from routes.admin_routes import admin_bp
from database.db_connection import close_db


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    cors_origins = app.config["CORS_ORIGINS"]
    CORS(
        app,
        resources={r"/api/*": {"origins": cors_origins}},
        supports_credentials="*" not in cors_origins,
    )
    jwt = JWTManager(app)

    @jwt.unauthorized_loader
    def missing_token(_reason):
        return jsonify(success=False, message="Authentication token is required"), 401

    @jwt.invalid_token_loader
    def invalid_token(_reason):
        return jsonify(success=False, message="Invalid or expired authentication token"), 401

    @jwt.expired_token_loader
    def expired_token(_header, _payload):
        return jsonify(success=False, message="Authentication token has expired"), 401

    app.teardown_appcontext(close_db)
    app.register_blueprint(auth_bp)
    app.register_blueprint(resource_bp)
    app.register_blueprint(booking_bp)
    app.register_blueprint(maintenance_bp)
    app.register_blueprint(admin_bp)

    @app.get("/api/health")
    def health():
        return jsonify(success=True, message="Smart Campus backend is running"), 200

    @app.get("/api/public/overview")
    def public_overview():
        from database.db_connection import get_db

        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute(
            """SELECT
                 (SELECT COUNT(*) FROM resources) AS total_facilities,
                 (SELECT COUNT(*) FROM resources WHERE availability_status='Available') AS available_facilities,
                 (SELECT COUNT(*) FROM bookings WHERE status='Approved') AS approved_bookings,
                 (SELECT COUNT(*) FROM maintenance WHERE status='Resolved') AS resolved_issues"""
        )
        stats = cursor.fetchone()
        cursor.execute(
            """SELECT id, facility_name, facility_type, location, capacity, availability_status
               FROM resources
               ORDER BY (availability_status='Available') DESC, id ASC
               LIMIT 6"""
        )
        facilities = cursor.fetchall()
        cursor.close()
        return jsonify(
            success=True,
            message="Public campus overview retrieved",
            data={"statistics": stats, "facilities": facilities},
        ), 200

    @app.errorhandler(404)
    def not_found(_error):
        return jsonify(success=False, message="Resource not found"), 404

    @app.errorhandler(405)
    def method_not_allowed(_error):
        return jsonify(success=False, message="Method not allowed"), 405

    @app.errorhandler(Exception)
    def handle_unexpected_error(error):
        if isinstance(error, HTTPException):
            return jsonify(success=False, message=error.description), error.code
        app.logger.exception("Unhandled backend error")
        return jsonify(success=False, message="Internal server error"), 500

    return app


app = create_app()

if __name__ == "__main__":
    app.run(
        host=os.getenv("FLASK_HOST", "0.0.0.0"),
        port=int(os.getenv("FLASK_PORT", "5000")),
        debug=os.getenv("FLASK_DEBUG", "false").lower() == "true",
    )
