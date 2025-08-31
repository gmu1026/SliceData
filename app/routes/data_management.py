"""Data management routes for saving and loading extraction configurations."""
from flask import Blueprint, request, session, send_file
import json
import io
import csv
from datetime import datetime
import logging

from app.utils.responses import ResponseHandler, ErrorCodes

logger = logging.getLogger(__name__)
data_mgmt_bp = Blueprint('data_management', __name__)

@data_mgmt_bp.route('/export/<format>', methods=['POST'])
def export_data(format):
    """Export extracted data in various formats."""
    try:
        if 'data' not in session:
            return ResponseHandler.error(
                message="No data available for export. Please extract data first.",
                status_code=400,
                error_code=ErrorCodes.SESSION_EXPIRED
            )
        
        # Get extraction parameters from request
        data = request.json.get('data', [])
        filename = request.json.get('filename', f'extracted_data_{datetime.now().strftime("%Y%m%d_%H%M%S")}')
        
        if not data:
            return ResponseHandler.error(
                message="No data provided for export",
                status_code=400
            )
        
        if format.lower() == 'json':
            return export_as_json(data, filename)
        elif format.lower() == 'csv':
            return export_as_csv(data, filename)
        else:
            return ResponseHandler.error(
                message=f"Unsupported export format: {format}",
                status_code=400
            )
            
    except Exception as e:
        logger.error(f"Export error: {str(e)}", exc_info=True)
        return ResponseHandler.error(
            message="Export failed",
            status_code=500
        )

def export_as_json(data, filename):
    """Export data as JSON file."""
    json_data = json.dumps(data, indent=2, ensure_ascii=False)
    
    output = io.StringIO()
    output.write(json_data)
    output.seek(0)
    
    return send_file(
        io.BytesIO(output.getvalue().encode('utf-8')),
        as_attachment=True,
        download_name=f"{filename}.json",
        mimetype='application/json'
    )

def export_as_csv(data, filename):
    """Export data as CSV file."""
    if not data or not isinstance(data, list):
        return ResponseHandler.error(
            message="Invalid data format for CSV export",
            status_code=400
        )
    
    output = io.StringIO()
    
    # Get all unique keys
    all_keys = set()
    for item in data:
        if isinstance(item, dict):
            all_keys.update(item.keys())
    
    all_keys = sorted(list(all_keys))
    
    if not all_keys:
        return ResponseHandler.error(
            message="No data fields found for CSV export",
            status_code=400
        )
    
    writer = csv.DictWriter(output, fieldnames=all_keys)
    writer.writeheader()
    
    for item in data:
        if isinstance(item, dict):
            # Handle nested objects by converting to string
            row = {}
            for key in all_keys:
                value = item.get(key, '')
                if isinstance(value, (dict, list)):
                    row[key] = json.dumps(value, ensure_ascii=False)
                else:
                    row[key] = str(value) if value is not None else ''
            writer.writerow(row)
    
    output.seek(0)
    
    return send_file(
        io.BytesIO(output.getvalue().encode('utf-8')),
        as_attachment=True,
        download_name=f"{filename}.csv",
        mimetype='text/csv'
    )

@data_mgmt_bp.route('/save-config', methods=['POST'])
def save_extraction_config():
    """Save current extraction configuration."""
    try:
        config = {
            'filters': request.json.get('filters', []),
            'timestamp': datetime.now().isoformat(),
            'version': '2.0'
        }
        
        config_json = json.dumps(config, indent=2)
        
        output = io.StringIO()
        output.write(config_json)
        output.seek(0)
        
        filename = request.json.get('filename', f'extraction_config_{datetime.now().strftime("%Y%m%d_%H%M%S")}')
        
        return send_file(
            io.BytesIO(output.getvalue().encode('utf-8')),
            as_attachment=True,
            download_name=f"{filename}.json",
            mimetype='application/json'
        )
        
    except Exception as e:
        logger.error(f"Config save error: {str(e)}", exc_info=True)
        return ResponseHandler.error(
            message="Failed to save configuration",
            status_code=500
        )

@data_mgmt_bp.route('/load-config', methods=['POST'])
def load_extraction_config():
    """Load extraction configuration from file."""
    try:
        if 'file' not in request.files or not request.files['file'].filename:
            return ResponseHandler.error(
                message="No configuration file provided",
                status_code=400
            )
        
        file = request.files['file']
        content = file.read().decode('utf-8')
        
        try:
            config = json.loads(content)
        except json.JSONDecodeError:
            return ResponseHandler.error(
                message="Invalid configuration file format",
                status_code=400
            )
        
        # Validate configuration structure
        if 'filters' not in config or not isinstance(config['filters'], list):
            return ResponseHandler.error(
                message="Invalid configuration structure",
                status_code=400
            )
        
        return ResponseHandler.success(
            data=config,
            message="Configuration loaded successfully"
        )
        
    except Exception as e:
        logger.error(f"Config load error: {str(e)}", exc_info=True)
        return ResponseHandler.error(
            message="Failed to load configuration",
            status_code=500
        )