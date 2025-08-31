"""Data processing and filtering services."""
import logging
from datetime import datetime
from typing import Any, List, Dict, Optional, Tuple
from app.config.settings import Config

logger = logging.getLogger(__name__)

class DataProcessor:
    """Handles data processing and filtering operations."""
    
    @staticmethod
    def apply_filters(data: Any, filters: List[Dict]) -> List[Dict]:
        """Apply filters to extract specific data."""
        if not filters:
            return data if isinstance(data, list) else [data] if data else []
        
        result = []
        
        # Handle nested structure like {"employees": [...]}
        if isinstance(data, dict) and len(data) == 1:
            key, value = next(iter(data.items()))
            if isinstance(value, list):
                # Process the array inside the nested structure
                for item in value:
                    if DataProcessor._apply_item_filters(item, filters):
                        extracted_item = DataProcessor._extract_item_data(item, filters)
                        if extracted_item:
                            result.append(extracted_item)
                return result
        
        # Handle direct array or object
        if isinstance(data, list):
            for item in data:
                if DataProcessor._apply_item_filters(item, filters):
                    extracted_item = DataProcessor._extract_item_data(item, filters)
                    if extracted_item:
                        result.append(extracted_item)
        elif isinstance(data, dict):
            if DataProcessor._apply_item_filters(data, filters):
                extracted_item = DataProcessor._extract_item_data(data, filters)
                if extracted_item:
                    result.append(extracted_item)
        
        return result
    
    @staticmethod
    def _apply_item_filters(item: Dict, filters: List[Dict]) -> bool:
        """Check if an item passes all filter conditions."""
        for filter_config in filters:
            if 'condition' in filter_config and filter_config['condition'] is not None:
                normalized_path = filter_config.get('normalizedPath', filter_config['path'])
                condition = filter_config['condition']
                
                # Get the key name from normalized path
                key_parts = [part for part in normalized_path.split('.') if part != '*']
                key = key_parts[-1] if key_parts else None
                
                if not key:
                    continue
                    
                # Get value directly from the item
                value = item.get(key) if isinstance(item, dict) else None
                
                # Check if the value satisfies the condition
                if not ConditionEvaluator.evaluate(value, condition):
                    return False
        return True
    
    @staticmethod
    def _extract_item_data(item: Dict, filters: List[Dict]) -> Optional[Dict]:
        """Extract specific data from an item based on filters."""
        result = {}
        
        for filter_config in filters:
            if filter_config.get('extract', True):
                normalized_path = filter_config.get('normalizedPath', filter_config['path'])
                
                # Get the key name from the normalized path
                key_parts = [part for part in normalized_path.split('.') if part != '*']
                key = key_parts[-1] if key_parts else 'value'
                
                # Extract value from item
                if key in item and isinstance(item, dict):
                    result[key] = item[key]
                elif len(key_parts) > 1:
                    # Handle nested paths
                    nested_path = '.'.join(key_parts)
                    value = DataProcessor._get_nested_value(item, nested_path)
                    result[key] = value
                else:
                    result[key] = None
        
        return result if result else None
    
    @staticmethod
    def _get_nested_value(data: Any, path: str) -> Any:
        """Get value from nested dictionary using dot notation."""
        keys = path.split('.')
        current = data
        
        for key in keys:
            if isinstance(current, dict) and key in current:
                current = current[key]
            elif isinstance(current, list):
                try:
                    index = int(key)
                    current = current[index]
                except (ValueError, IndexError):
                    return None
            else:
                return None
        
        return current

class ConditionEvaluator:
    """Evaluates filter conditions against values."""
    
    @staticmethod
    def evaluate(value: Any, condition: Dict) -> bool:
        """Evaluate a condition against a value."""
        if not condition:
            return True
            
        operator = condition.get('operator', '==')
        expected = condition.get('value')
        
        try:
            if operator == '==':
                return str(value) == str(expected)
            elif operator == '!=':
                return str(value) != str(expected)
            elif operator in ['>', '<', '>=', '<=']:
                return ConditionEvaluator._compare_values(value, expected, operator)
            elif operator == 'contains':
                return expected in str(value) if value is not None else False
            elif operator == 'not_contains':
                return expected not in str(value) if value is not None else True
            else:
                logger.warning(f"Unknown operator: {operator}")
                return True
                
        except Exception as e:
            logger.error(f"Error evaluating condition: {e}")
            return False
    
    @staticmethod
    def _compare_values(value: Any, expected: Any, operator: str) -> bool:
        """Compare values with numeric, date, or string comparison."""
        # Try numeric comparison first
        try:
            num_value = float(value)
            num_expected = float(expected)
            
            if operator == '>':
                return num_value > num_expected
            elif operator == '<':
                return num_value < num_expected
            elif operator == '>=':
                return num_value >= num_expected
            elif operator == '<=':
                return num_value <= num_expected
        except (ValueError, TypeError):
            pass
        
        # Try date comparison
        try:
            date_formats = ['%Y-%m-%d', '%Y/%m/%d', '%d/%m/%Y', '%m/%d/%Y', '%Y-%m-%d %H:%M:%S']
            
            value_date = None
            expected_date = None
            
            for fmt in date_formats:
                try:
                    value_date = datetime.strptime(str(value), fmt)
                    break
                except ValueError:
                    continue
            
            for fmt in date_formats:
                try:
                    expected_date = datetime.strptime(str(expected), fmt)
                    break
                except ValueError:
                    continue
            
            if value_date and expected_date:
                if operator == '>':
                    return value_date > expected_date
                elif operator == '<':
                    return value_date < expected_date
                elif operator == '>=':
                    return value_date >= expected_date
                elif operator == '<=':
                    return value_date <= expected_date
        except Exception:
            pass
        
        # Fall back to string comparison
        str_value = str(value)
        str_expected = str(expected)
        
        if operator == '>':
            return str_value > str_expected
        elif operator == '<':
            return str_value < str_expected
        elif operator == '>=':
            return str_value >= str_expected
        elif operator == '<=':
            return str_value <= str_expected
        
        return False