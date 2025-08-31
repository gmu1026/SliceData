"""File and data validation utilities."""
import mimetypes
import json
import pandas as pd
import io
from pathlib import Path
from typing import Tuple, Optional, Any, Dict
from werkzeug.datastructures import FileStorage

from app.config.settings import Config
from app.utils.responses import ErrorCodes

class FileValidator:
    """Validates uploaded files for security and format."""
    
    @staticmethod
    def validate_file(file: FileStorage) -> Tuple[bool, Optional[str]]:
        """
        Validate uploaded file for security and format.
        Returns: (is_valid, error_message)
        """
        if not file or not file.filename:
            return False, "No file provided"
        
        # Check file extension
        file_ext = Path(file.filename).suffix.lower()
        if file_ext not in Config.ALLOWED_EXTENSIONS:
            return False, f"Unsupported file type. Allowed: {', '.join(Config.ALLOWED_EXTENSIONS)}"
        
        # Check MIME type
        mime_type, _ = mimetypes.guess_type(file.filename)
        if mime_type not in Config.ALLOWED_MIME_TYPES:
            return False, f"Invalid file format. Expected: JSON or CSV"
        
        # Check file size (additional safety check)
        if hasattr(file, 'content_length') and file.content_length:
            if file.content_length > Config.MAX_CONTENT_LENGTH:
                return False, "File too large"
        
        return True, None
    
    @staticmethod
    def parse_file_content(file: FileStorage) -> Tuple[Optional[Any], Optional[str], Optional[str]]:
        """
        Parse file content and return data, data_type, error_message.
        Returns: (data, data_type, error_message)
        """
        try:
            content = file.read().decode('utf-8')
            file_ext = Path(file.filename).suffix.lower()
            
            if file_ext == '.json':
                try:
                    data = json.loads(content)
                    return data, 'json', None
                except json.JSONDecodeError as e:
                    return None, None, f"Invalid JSON format: {str(e)}"
            
            elif file_ext == '.csv':
                try:
                    df = pd.read_csv(io.StringIO(content))
                    if len(df) > Config.MAX_ROWS_PREVIEW:
                        df = df.head(Config.MAX_ROWS_PREVIEW)
                    data = df.to_dict('records')
                    return data, 'csv', None
                except Exception as e:
                    return None, None, f"Invalid CSV format: {str(e)}"
            
            return None, None, "Unsupported file type"
            
        except UnicodeDecodeError:
            return None, None, "File encoding not supported. Please use UTF-8"
        except Exception as e:
            return None, None, f"Error reading file: {str(e)}"

class DataValidator:
    """Validates data structure and content."""
    
    @staticmethod
    def validate_text_data(text_data: str) -> Tuple[Optional[Any], Optional[str], Optional[str]]:
        """
        Validate and parse text data.
        Returns: (data, data_type, error_message)
        """
        if not text_data or not text_data.strip():
            return None, None, "No data provided"
        
        text_data = text_data.strip()
        
        # Try JSON first
        try:
            data = json.loads(text_data)
            return data, 'json', None
        except json.JSONDecodeError:
            pass
        
        # Try CSV
        try:
            df = pd.read_csv(io.StringIO(text_data))
            if len(df) > Config.MAX_ROWS_PREVIEW:
                df = df.head(Config.MAX_ROWS_PREVIEW)
            data = df.to_dict('records')
            return data, 'csv', None
        except Exception:
            pass
        
        return None, None, "Unable to parse data as JSON or CSV"
    
    @staticmethod
    def validate_filters(filters: list) -> Tuple[bool, Optional[str]]:
        """
        Validate filter configuration.
        Returns: (is_valid, error_message)
        """
        if not isinstance(filters, list):
            return False, "Filters must be a list"
        
        if len(filters) > Config.MAX_FILTER_CONDITIONS:
            return False, f"Too many filter conditions. Maximum: {Config.MAX_FILTER_CONDITIONS}"
        
        for i, filter_config in enumerate(filters):
            if not isinstance(filter_config, dict):
                return False, f"Filter {i+1} must be an object"
            
            if 'path' not in filter_config:
                return False, f"Filter {i+1} missing required 'path' field"
            
            if 'condition' in filter_config and filter_config['condition']:
                condition = filter_config['condition']
                if not isinstance(condition, dict):
                    return False, f"Filter {i+1} condition must be an object"
                
                if 'operator' not in condition:
                    return False, f"Filter {i+1} condition missing 'operator'"
                
                valid_operators = ['==', '!=', '>', '<', '>=', '<=', 'contains', 'not_contains']
                if condition['operator'] not in valid_operators:
                    return False, f"Filter {i+1} has invalid operator. Valid: {valid_operators}"
        
        return True, None