"""Application factory and configuration."""
from flask import Flask, render_template
import logging
import os

from app.config.settings import config
from app.routes.upload import upload_bp
from app.routes.extract import extract_bp
from app.routes.data_management import data_mgmt_bp

def create_app(config_name=None):
    """Create and configure Flask application."""
    app = Flask(__name__, 
                static_folder='../static',
                template_folder='../templates')
    
    # Load configuration
    config_name = config_name or os.environ.get('FLASK_CONFIG', 'default')
    app.config.from_object(config[config_name])
    
    # Configure logging
    if not app.debug:
        logging.basicConfig(
            level=logging.INFO,
            format='%(asctime)s %(levelname)s: %(message)s'
        )
    
    # Register blueprints
    app.register_blueprint(upload_bp)
    app.register_blueprint(extract_bp)
    app.register_blueprint(data_mgmt_bp)
    
    # Main routes
    @app.route('/')
    def index():
        """Main application page."""
        return render_template('index.html')
    
    @app.route('/health')
    def health_check():
        """Health check endpoint."""
        return {'status': 'healthy', 'version': '2.0.0'}
    
    @app.errorhandler(413)
    def file_too_large(error):
        """Handle file too large errors."""
        from app.utils.responses import ResponseHandler, ErrorCodes
        return ResponseHandler.error(
            message="File too large. Maximum size is 32MB.",
            status_code=413,
            error_code=ErrorCodes.FILE_TOO_LARGE
        )
    
    @app.errorhandler(404)
    def not_found(error):
        """Handle 404 errors."""
        return render_template('404.html'), 404
    
    @app.errorhandler(500)
    def internal_error(error):
        """Handle 500 errors."""
        logging.error(f"Internal server error: {error}")
        from app.utils.responses import ResponseHandler
        return ResponseHandler.error(
            message="Internal server error occurred",
            status_code=500
        )
    
    return app