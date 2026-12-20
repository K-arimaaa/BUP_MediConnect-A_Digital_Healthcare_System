import os
from datetime import timedelta
from flask import Flask, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from dotenv import load_dotenv

load_dotenv()

db = SQLAlchemy()
jwt = JWTManager()

def create_app():
    app = Flask(__name__)

    # Database Configuration (Mandatory: PostgreSQL)
    database_url = os.getenv('DATABASE_URL')
    if not database_url:
        raise RuntimeError('DATABASE_URL must be set in the environment.')
    
    # Normalize postgres:// to postgresql:// if needed
    if database_url.startswith('postgres://'):
        database_url = database_url.replace('postgres://', 'postgresql://', 1)
        
    app.config['SQLALCHEMY_DATABASE_URI'] = database_url
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['SQLALCHEMY_ENGINE_OPTIONS'] = {
        'pool_pre_ping': True,
        'pool_recycle': 300,
    }

    # JWT Authentication Configuration
    jwt_secret_key = os.getenv('JWT_SECRET_KEY')
    if not jwt_secret_key or jwt_secret_key == 'replace-with-a-random-secret-before-running':
        raise RuntimeError('Set JWT_SECRET_KEY to a unique secret before starting the application.')
    app.config['JWT_SECRET_KEY'] = jwt_secret_key
    app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=12)

    # CORS Configuration
    allowed_origins = [
        os.getenv('FRONTEND_ORIGIN', 'http://localhost:5173'),
        'http://localhost:5173',
        'http://localhost:5174',
        'http://localhost:3000',
        'http://127.0.0.1:5173'
    ]
    CORS(
        app,
        resources={r'/api/*': {'origins': allowed_origins}},
        supports_credentials=True,
        allow_headers=['Content-Type', 'Authorization'],
        methods=['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
    )

    db.init_app(app)
    jwt.init_app(app)

    # JWT Error handlers for clean API responses
    @jwt.unauthorized_loader
    def unauthorized_callback(callback):
        return jsonify({'message': 'Missing or invalid authentication token.'}), 401

    @jwt.invalid_token_loader
    def invalid_token_callback(callback):
        return jsonify({'message': 'Invalid authentication token.'}), 401

    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        return jsonify({'message': 'Authentication token has expired. Please log in again.'}), 401

    # Register API blueprint
    from .routes import api
    app.register_blueprint(api, url_prefix='/api')

    @app.get('/api/health')
    def health():
        db_status = 'connected'
        db_error = None
        try:
            db.session.execute(db.text('SELECT 1'))
        except Exception as e:
            db_status = 'disconnected'
            db_error = str(e)
            
        return jsonify({
            'status': 'ok' if db_status == 'connected' else 'degraded',
            'service': 'BUP MediConnect Flask REST API',
            'database': {
                'engine': 'PostgreSQL',
                'status': db_status,
                'error': db_error
            }
        })

    # Serve built React Frontend when available (Unified Fullstack Mode)
    from flask import send_from_directory
    frontend_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'BUP_MediConnect Frontend', 'dist'))
    if not os.path.exists(frontend_dist):
        frontend_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'frontend', 'dist'))

    if os.path.exists(frontend_dist):
        @app.route('/', defaults={'path': ''})
        @app.route('/<path:path>')
        def serve_frontend(path):
            if path.startswith('api/') or path == 'api':
                return jsonify({'message': 'API endpoint not found'}), 404
            file_path = os.path.join(frontend_dist, path)
            if path != "" and os.path.exists(file_path) and os.path.isfile(file_path):
                return send_from_directory(frontend_dist, path)
            return send_from_directory(frontend_dist, 'index.html')

    return app
