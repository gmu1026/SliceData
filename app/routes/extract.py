"""Data extraction route handlers."""
from flask import Blueprint, request, session
import logging

from app.services.data_processor import DataProcessor
from app.utils.validators import DataValidator
from app.utils.responses import ResponseHandler, ErrorCodes

logger = logging.getLogger(__name__)
extract_bp = Blueprint('extract', __name__)

@extract_bp.route('/extract', methods=['POST'])
def extract_data():
    """Extract filtered data based on user selections."""
    try:
        # Check if data exists in session
        if 'data' not in session:
            return ResponseHandler.error(
                message="No data loaded. Please upload data first.",
                status_code=400,
                error_code=ErrorCodes.SESSION_EXPIRED
            )
        
        data = session['data']
        filters = request.json.get('filters', []) if request.json else []
        
        # Validate filters
        is_valid, error_msg = DataValidator.validate_filters(filters)
        if not is_valid:
            return ResponseHandler.error(
                message=error_msg,
                status_code=422,
                error_code=ErrorCodes.FILTER_ERROR
            )
        
        logger.info(f"Processing extraction with {len(filters)} filter(s)")
        
        # Apply filters and extract data
        extracted_data = DataProcessor.apply_filters(data, filters)
        
        result_info = {
            'total_records': len(extracted_data),
            'has_filters': len(filters) > 0,
            'filter_count': len(filters)
        }
        
        logger.info(f"Extraction completed: {result_info['total_records']} records extracted")
        
        return ResponseHandler.success(
            data={
                'extracted_data': extracted_data,
                'info': result_info
            },
            message=f"Successfully extracted {result_info['total_records']} records"
        )
        
    except Exception as e:
        logger.error(f"Extraction error: {str(e)}", exc_info=True)
        return ResponseHandler.error(
            message="An error occurred while extracting data",
            status_code=500,
            error_code=ErrorCodes.PROCESSING_ERROR
        )

@extract_bp.route('/clear-session', methods=['POST'])
def clear_session():
    """Clear session data."""
    try:
        session.clear()
        return ResponseHandler.success(message="Session cleared successfully")
    except Exception as e:
        logger.error(f"Session clear error: {str(e)}")
        return ResponseHandler.error(
            message="Error clearing session",
            status_code=500
        )