# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Flask web application for extracting and filtering data from JSON and CSV files. Users can upload files or paste data, then use an interactive UI to select specific keys/paths and apply filter conditions to extract subsets of data while preserving object structure.

## Development Commands

### Running the Application
```bash
# Install dependencies
uv sync

# Copy environment configuration
cp .env.example .env

# Start development server (runs on port 8080 to avoid conflicts with macOS AirTunes on port 5000)
uv run python run.py
```

### Key Technical Details

- **Port Configuration**: The application runs on port 8080 instead of Flask's default 5000 due to macOS AirTunes service conflicts
- **Session Storage**: Data is stored in Flask sessions for processing between upload and extraction requests
- **File Size Limit**: 16MB maximum file upload size configured in Flask

## Architecture

### Backend (Flask)
- **app.py**: Main Flask application with three core endpoints:
  - `/` - Serves the main UI
  - `/upload` - Handles file uploads and text input, stores parsed data in session
  - `/extract` - Applies filters and extracts data based on user selections

### Frontend Structure
- **templates/index.html**: Single-page application with tabbed interface for upload/paste
- **static/js/main.js**: Handles all frontend logic including:
  - File upload and drag-and-drop
  - Interactive data visualization with clickable keys
  - Dynamic filter UI generation
  - Path normalization (converts `employees.0.name` to `employees.*.name`)

### Data Processing Pipeline

1. **Upload Phase**: JSON/CSV data is parsed and stored in Flask session
2. **Visualization Phase**: Data is rendered as interactive nested structure where users can click on keys
3. **Path Normalization**: Array indices are automatically converted to wildcards (e.g., `employees.0.department` becomes `employees.*.department`)
4. **Filter Application**: 
   - Conditions are evaluated per object using direct key access
   - Supports string, numeric, and date comparisons
   - Date formats supported: `YYYY-MM-DD`, `YYYY/MM/DD`, `DD/MM/YYYY`, `MM/DD/YYYY`
5. **Extraction**: Returns array of objects containing only selected keys that meet filter conditions

### Key Functions

#### Backend (app.py)
- `apply_filters()`: Handles nested data structures like `{"employees": [...]}` and processes individual objects
- `apply_item_filters()`: Evaluates filter conditions against individual data objects
- `extract_item_data()`: Extracts only selected keys from objects that pass filters
- `evaluate_condition()`: Smart comparison logic that handles strings, numbers, and dates
- `get_values_by_normalized_path()`: Recursively extracts values using wildcard paths

#### Frontend (main.js)
- `normalizePathForBulkOperation()`: Converts array indices to wildcards for bulk operations
- `getAllValuesAtNormalizedPath()`: Extracts all matching values using wildcard patterns
- `togglePathSelection()`: Manages UI selection state and visual feedback
- `updateSelectedPaths()`: Renders filter configuration UI with sample values

### Data Flow Example

```
Input: {"employees": [{"name": "John", "dept": "IT"}, {"name": "Jane", "dept": "HR"}]}

1. User clicks on "dept" key in first employee
2. Path "employees.0.dept" gets normalized to "employees.*.dept"  
3. UI shows both employees' dept values as samples
4. User can add filter: dept == "IT"
5. Extraction returns: [{"dept": "IT"}] (only John's record)
```

## Important Implementation Notes

- **Nested Structure Handling**: The app automatically detects structures like `{"employees": [...]}` and processes the nested array directly
- **Array Index Normalization**: All numeric indices in paths are converted to wildcards to enable bulk operations across all array elements
- **Filter Logic**: Uses direct key access (`item.get(key)`) rather than complex path traversal for better performance and reliability
- **Date Comparison**: Implements fallback logic from numeric → date → string comparison for flexible filtering
- **Error Handling**: Extensive logging in debug mode to help troubleshoot data processing issues