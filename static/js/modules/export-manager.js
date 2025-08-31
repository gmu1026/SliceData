/**
 * Export management module for downloading extracted data
 */
class ExportManager {
    constructor() {
        this.supportedFormats = ['json', 'csv', 'xlsx'];
    }

    /**
     * Export data in specified format
     * @param {Array} data - Data to export
     * @param {string} format - Export format (json, csv, xlsx)
     * @param {string} filename - Base filename
     */
    exportData(data, format = 'json', filename = 'extracted_data') {
        if (!data || data.length === 0) {
            window.uiManager?.showMessage('No data to export', 'warning');
            return;
        }

        try {
            switch (format.toLowerCase()) {
                case 'json':
                    this.exportAsJson(data, filename);
                    break;
                case 'csv':
                    this.exportAsCsv(data, filename);
                    break;
                case 'xlsx':
                    this.exportAsExcel(data, filename);
                    break;
                default:
                    throw new Error(`Unsupported format: ${format}`);
            }

            window.uiManager?.showMessage(`Data exported as ${format.toUpperCase()}`, 'success');
        } catch (error) {
            console.error('Export error:', error);
            window.uiManager?.showMessage(`Export failed: ${error.message}`, 'error');
        }
    }

    /**
     * Export data as JSON file
     * @param {Array} data - Data to export
     * @param {string} filename - Base filename
     */
    exportAsJson(data, filename) {
        const jsonData = JSON.stringify(data, null, 2);
        this.downloadFile(jsonData, `${filename}.json`, 'application/json');
    }

    /**
     * Export data as CSV file
     * @param {Array} data - Data to export
     * @param {string} filename - Base filename
     */
    exportAsCsv(data, filename) {
        if (!Array.isArray(data) || data.length === 0) {
            throw new Error('No data to export');
        }

        // Get all unique keys from the data
        const keys = [...new Set(data.flatMap(Object.keys))];
        
        // Create CSV header
        const csvLines = [keys.join(',')];
        
        // Add data rows
        data.forEach(row => {
            const values = keys.map(key => {
                const value = row[key];
                if (value === null || value === undefined) {
                    return '';
                }
                // Escape CSV special characters
                const stringValue = String(value);
                if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
                    return `"${stringValue.replace(/"/g, '""')}"`;
                }
                return stringValue;
            });
            csvLines.push(values.join(','));
        });

        const csvData = csvLines.join('\n');
        this.downloadFile(csvData, `${filename}.csv`, 'text/csv');
    }

    /**
     * Export data as Excel file (simplified version)
     * @param {Array} data - Data to export
     * @param {string} filename - Base filename
     */
    exportAsExcel(data, filename) {
        // For now, use CSV format with Excel MIME type
        // In a real implementation, you would use a library like SheetJS
        this.exportAsCsv(data, filename.replace('.xlsx', ''));
        window.uiManager?.showMessage('Excel export uses CSV format. For full Excel support, consider using a dedicated library.', 'info');
    }

    /**
     * Download file to user's computer
     * @param {string} content - File content
     * @param {string} filename - Filename with extension
     * @param {string} mimeType - MIME type
     */
    downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        
        // Cleanup
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    /**
     * Create export UI elements
     * @param {HTMLElement} container - Container to add export buttons to
     * @param {Array} data - Data to export
     */
    createExportUI(container, data) {
        if (!data || data.length === 0) {
            return;
        }

        const exportDiv = document.createElement('div');
        exportDiv.className = 'export-controls mt-3';
        exportDiv.innerHTML = `
            <div class="export-section">
                <h4>Export Options</h4>
                <div class="export-buttons">
                    <button class="btn btn-secondary btn-sm" onclick="window.exportManager.exportData(arguments[0], 'json')" 
                            title="Export as JSON file">
                        📄 JSON
                    </button>
                    <button class="btn btn-secondary btn-sm" onclick="window.exportManager.exportData(arguments[0], 'csv')" 
                            title="Export as CSV file">
                        📊 CSV
                    </button>
                    <button class="btn btn-secondary btn-sm" onclick="window.exportManager.copyToClipboard(arguments[0])" 
                            title="Copy JSON to clipboard">
                        📋 Copy
                    </button>
                </div>
            </div>
        `;

        // Bind data to buttons
        const buttons = exportDiv.querySelectorAll('button');
        buttons.forEach(button => {
            button.onclick = button.onclick.bind(null, data);
        });

        container.appendChild(exportDiv);
    }

    /**
     * Copy data to clipboard
     * @param {Array} data - Data to copy
     */
    async copyToClipboard(data) {
        try {
            const jsonData = JSON.stringify(data, null, 2);
            
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(jsonData);
            } else {
                // Fallback for older browsers
                const textArea = document.createElement('textarea');
                textArea.value = jsonData;
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
            }
            
            window.uiManager?.showMessage('Data copied to clipboard', 'success');
        } catch (error) {
            console.error('Copy failed:', error);
            window.uiManager?.showMessage('Failed to copy data to clipboard', 'error');
        }
    }

    /**
     * Get suggested filename based on current date and filters
     * @param {Array} filters - Current filters
     * @returns {string} Suggested filename
     */
    getSuggestedFilename(filters = []) {
        const now = new Date();
        const dateStr = now.toISOString().split('T')[0]; // YYYY-MM-DD format
        
        const filterNames = filters
            .filter(f => f.extract)
            .map(f => f.normalizedPath.split('.').pop())
            .join('_');
        
        const baseName = filterNames ? `extracted_${filterNames}` : 'extracted_data';
        return `${baseName}_${dateStr}`;
    }
}

// Export for use in other modules
window.ExportManager = ExportManager;