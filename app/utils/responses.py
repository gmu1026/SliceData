"""Standardized response utilities."""
from flask import jsonify
from typing import Any, Optional, Dict
import logging

logger = logging.getLogger(__name__)

class ResponseHandler:
    """Handles standardized API responses."""
    
    @staticmethod
    def success(data: Any = None, message: str = "Success", status_code: int = 200):
        """Create a success response."""
        response_data = {
            'success': True,
            'message': message,
        }
        
        if data is not None:
            response_data['data'] = data
            
        return jsonify(response_data), status_code
    
    @staticmethod
    def error(
        message: str, 
        status_code: int = 400, 
        error_code: Optional[str] = None,
        details: Optional[Dict] = None
    ):
        """Create an error response."""
        response_data = {
            'success': False,
            'error': {
                'message': message,
                'code': error_code or f'E{status_code}',
            }
        }
        
        if details:
            response_data['error']['details'] = details
            
        # Log error for debugging
        logger.error(f"Error {status_code}: {message}", extra={'details': details})
        
        return jsonify(response_data), status_code
    
    @staticmethod
    def validation_error(errors: Dict[str, str]):
        """Create a validation error response."""
        return ResponseHandler.error(
            message="Validation failed",
            status_code=422,
            error_code="VALIDATION_ERROR",
            details=errors
        )

class ErrorCodes:
    """Standard error codes."""
    INVALID_FILE_TYPE = "INVALID_FILE_TYPE"
    FILE_TOO_LARGE = "FILE_TOO_LARGE"
    DATA_PARSE_ERROR = "DATA_PARSE_ERROR"
    NO_DATA_PROVIDED = "NO_DATA_PROVIDED"
    SESSION_EXPIRED = "SESSION_EXPIRED"
    FILTER_ERROR = "FILTER_ERROR"
    PROCESSING_ERROR = "PROCESSING_ERROR"