"""Upload route handlers."""
from flask import Blueprint, request, session
import logging

from app.utils.validators import FileValidator, DataValidator
from app.utils.responses import ResponseHandler, ErrorCodes

logger = logging.getLogger(__name__)
upload_bp = Blueprint('upload', __name__)

@upload_bp.route('/upload', methods=['POST'])
def upload_data():
    """Handle file uploads and text data input."""
    try:
        data = None
        data_type = None
        
        # Check if file was uploaded
        if 'file' in request.files and request.files['file'].filename:
            file = request.files['file']
            
            # Validate file
            is_valid, error_msg = FileValidator.validate_file(file)
            if not is_valid:
                return ResponseHandler.error(
                    message=error_msg,
                    status_code=400,
                    error_code=ErrorCodes.INVALID_FILE_TYPE
                )
            
            # Parse file content
            data, data_type, error_msg = FileValidator.parse_file_content(file)
            if error_msg:
                return ResponseHandler.error(
                    message=error_msg,
                    status_code=400,
                    error_code=ErrorCodes.DATA_PARSE_ERROR
                )
                
        # Check if text was pasted
        elif 'text_data' in request.form and request.form['text_data'].strip():
            text_data = request.form['text_data'].strip()
            
            data, data_type, error_msg = DataValidator.validate_text_data(text_data)
            if error_msg:
                return ResponseHandler.error(
                    message=error_msg,
                    status_code=400,
                    error_code=ErrorCodes.DATA_PARSE_ERROR
                )
        else:
            return ResponseHandler.error(
                message="No data provided. Please upload a file or paste data.",
                status_code=400,
                error_code=ErrorCodes.NO_DATA_PROVIDED
            )
        
        # Store data in session for further processing
        session['data'] = data
        session['data_type'] = data_type
        session.permanent = True
        
        logger.info(f"Successfully processed {data_type} data with {len(data) if isinstance(data, list) else 1} records")
        
        return ResponseHandler.success(
            data={
                'data': data,
                'data_type': data_type,
                'record_count': len(data) if isinstance(data, list) else 1
            },
            message="Data uploaded and processed successfully"
        )
        
    except Exception as e:
        logger.error(f"Upload error: {str(e)}", exc_info=True)
        return ResponseHandler.error(
            message="An unexpected error occurred while processing your data",
            status_code=500,
            error_code=ErrorCodes.PROCESSING_ERROR
        )