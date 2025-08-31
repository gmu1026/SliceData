/**
 * UI management module for handling interface interactions and state
 */
class UiManager {
    constructor() {
        this.initializeEventListeners();
    }

    /**
     * Initialize all event listeners
     */
    initializeEventListeners() {
        // Tab switching
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('tab-button')) {
                const tabName = e.target.textContent.includes('파일') ? 'file' : 'text';
                this.switchTab(tabName);
            }
        });

        // File upload
        const fileInput = document.getElementById('file-input');
        if (fileInput) {
            fileInput.addEventListener('change', this.handleFileSelect.bind(this));
        }

        // Drag and drop
        const fileUpload = document.querySelector('.file-upload');
        if (fileUpload) {
            fileUpload.addEventListener('dragover', this.handleDragOver);
            fileUpload.addEventListener('dragleave', this.handleDragLeave);
            fileUpload.addEventListener('drop', this.handleDrop.bind(this));
        }

        // Text processing
        const processTextBtn = document.querySelector('[onclick="processTextData()"]');
        if (processTextBtn) {
            processTextBtn.onclick = this.processTextData.bind(this);
        }

        // Extract data button
        const extractBtn = document.querySelector('[onclick="extractData()"]');
        if (extractBtn) {
            extractBtn.onclick = this.extractData.bind(this);
        }

        // Clear filters button
        const clearBtn = document.querySelector('[onclick="clearFilters()"]');
        if (clearBtn) {
            clearBtn.onclick = this.clearFilters.bind(this);
        }
    }

    /**
     * Switch between tabs
     * @param {string} tabName - Name of tab to switch to
     */
    switchTab(tabName) {
        document.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        
        document.querySelector(`button[onclick*="${tabName}"]`).classList.add('active');
        document.getElementById(`${tabName}-tab`).classList.add('active');
    }

    /**
     * Handle file selection
     * @param {Event} event - File input change event
     */
    handleFileSelect(event) {
        const file = event.target.files[0];
        if (file) {
            const formData = new FormData();
            formData.append('file', file);
            this.uploadData(formData);
        }
    }

    /**
     * Handle drag over
     * @param {Event} event - Drag event
     */
    handleDragOver(event) {
        event.preventDefault();
        event.currentTarget.classList.add('dragover');
    }

    /**
     * Handle drag leave
     * @param {Event} event - Drag event
     */
    handleDragLeave(event) {
        event.currentTarget.classList.remove('dragover');
    }

    /**
     * Handle file drop
     * @param {Event} event - Drop event
     */
    handleDrop(event) {
        event.preventDefault();
        event.currentTarget.classList.remove('dragover');
        
        const files = event.dataTransfer.files;
        if (files.length > 0) {
            const formData = new FormData();
            formData.append('file', files[0]);
            this.uploadData(formData);
        }
    }

    /**
     * Process text data
     */
    processTextData() {
        const textData = document.getElementById('text-input').value.trim();
        if (!textData) {
            this.showMessage('Please enter data to process.', 'error');
            return;
        }
        
        const formData = new FormData();
        formData.append('text_data', textData);
        this.uploadData(formData);
    }

    /**
     * Upload data to server
     * @param {FormData} formData - Form data to upload
     */
    async uploadData(formData) {
        try {
            const result = await window.apiClient.uploadData(formData);
            
            if (result.success) {
                window.dataVisualizer.displayData(result.data.data, result.data.data_type);
                this.showMessage(
                    `Data loaded successfully! Found ${result.data.record_count} record(s).`, 
                    'success'
                );
            }
        } catch (error) {
            this.showMessage(error.message, 'error');
        }
    }

    /**
     * Extract data with current filters
     */
    async extractData() {
        if (!window.pathManager.getSelectedPaths().length) {
            this.showMessage('Please select at least one field to extract.', 'error');
            return;
        }

        try {
            const filters = window.pathManager.getSelectedPaths();
            const result = await window.apiClient.extractData(filters);
            
            if (result.success) {
                this.displayResults(result.data.extracted_data);
                this.showMessage(result.message, 'success');
            }
        } catch (error) {
            this.showMessage(error.message, 'error');
        }
    }

    /**
     * Clear all filters
     */
    clearFilters() {
        if (window.pathManager) {
            window.pathManager.clearFilters();
        }
        this.showMessage('Filters cleared.', 'info');
    }

    /**
     * Display extraction results
     * @param {Array} data - Extracted data
     */
    displayResults(data) {
        const viewer = document.getElementById('results-viewer');
        const resultsSection = document.getElementById('results-section');
        
        if (!data || data.length === 0) {
            viewer.innerHTML = '<p class="text-muted">No data matches the current filters.</p>';
        } else {
            // Create table view
            let html = `
                <div class="results-summary">
                    <strong>Extracted ${data.length} record(s)</strong>
                </div>
            `;

            if (data.length > 0 && typeof data[0] === 'object') {
                html += this.generateTableHTML(data);
            }

            // Add export controls
            html += this.createExportControls(data);

            // Add JSON view toggle
            html += `
                <div class="mt-3">
                    <button class="btn btn-secondary" onclick="window.uiManager.toggleJsonView()">
                        Show JSON Format
                    </button>
                    <div id="json-view" class="hidden mt-2">
                        <pre class="p-2" style="background: #f8f9fa; border-radius: 5px; overflow: auto; max-height: 300px;">${JSON.stringify(data, null, 2)}</pre>
                    </div>
                </div>
            `;

            viewer.innerHTML = html;
        }
        
        resultsSection.style.display = 'block';
        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }

    /**
     * Generate HTML table for results
     * @param {Array} data - Data to display
     * @returns {string} HTML string
     */
    generateTableHTML(data) {
        if (!data.length) return '';

        const keys = Object.keys(data[0]);
        let html = '<table class="results-table">';
        
        // Header
        html += '<thead><tr>';
        keys.forEach(key => {
            html += `<th>${this.escapeHtml(key)}</th>`;
        });
        html += '</tr></thead>';
        
        // Body
        html += '<tbody>';
        data.slice(0, 100).forEach(row => { // Limit to 100 rows for performance
            html += '<tr>';
            keys.forEach(key => {
                const value = row[key];
                const displayValue = typeof value === 'object' ? 
                    JSON.stringify(value) : 
                    String(value || '');
                html += `<td>${this.escapeHtml(displayValue)}</td>`;
            });
            html += '</tr>';
        });
        html += '</tbody></table>';
        
        if (data.length > 100) {
            html += `<div class="text-muted mt-2">Showing first 100 of ${data.length} records</div>`;
        }
        
        return html;
    }

    /**
     * Create export controls
     * @param {Array} data - Data to export
     * @returns {string} HTML string
     */
    createExportControls(data) {
        if (!data || data.length === 0) {
            return '';
        }

        return `
            <div class="export-controls mt-3 p-2" style="background: #f8f9fa; border-radius: 5px; border: 1px solid #e9ecef;">
                <h5 style="margin-bottom: 10px;">📥 Export Options</h5>
                <div class="export-buttons">
                    <button class="btn btn-secondary btn-sm" onclick="window.exportManager.exportData(JSON.parse('${JSON.stringify(data).replace(/'/g, "\\'")}'), 'json')" 
                            title="Download as JSON file">
                        📄 JSON
                    </button>
                    <button class="btn btn-secondary btn-sm" onclick="window.exportManager.exportData(JSON.parse('${JSON.stringify(data).replace(/'/g, "\\'")}'), 'csv')" 
                            title="Download as CSV file">
                        📊 CSV
                    </button>
                    <button class="btn btn-secondary btn-sm" onclick="window.exportManager.copyToClipboard(JSON.parse('${JSON.stringify(data).replace(/'/g, "\\'")}}'))" 
                            title="Copy JSON to clipboard">
                        📋 Copy
                    </button>
                </div>
                <div class="small text-muted mt-1">
                    💡 CSV export works best with flat data structures
                </div>
            </div>
        `;
    }

    /**
     * Toggle JSON view
     */
    toggleJsonView() {
        const jsonView = document.getElementById('json-view');
        const button = event.target;
        
        if (jsonView.classList.contains('hidden')) {
            jsonView.classList.remove('hidden');
            button.textContent = 'Hide JSON Format';
        } else {
            jsonView.classList.add('hidden');
            button.textContent = 'Show JSON Format';
        }
    }

    /**
     * Show loading state
     * @param {boolean} show - Whether to show loading
     */
    showLoading(show) {
        const loading = document.getElementById('loading');
        if (loading) {
            loading.style.display = show ? 'block' : 'none';
        }
    }

    /**
     * Show message to user
     * @param {string} message - Message text
     * @param {string} type - Message type (success, error, warning, info)
     */
    showMessage(message, type = 'info') {
        const messageArea = document.getElementById('message-area');
        if (!messageArea) return;

        messageArea.innerHTML = `<div class="message ${type}">${this.escapeHtml(message)}</div>`;
        
        // Auto-hide after 5 seconds for success/info messages
        if (type === 'success' || type === 'info') {
            setTimeout(() => {
                if (messageArea.innerHTML.includes(message)) {
                    messageArea.innerHTML = '';
                }
            }, 5000);
        }
    }

    /**
     * Clear all messages
     */
    clearMessage() {
        const messageArea = document.getElementById('message-area');
        if (messageArea) {
            messageArea.innerHTML = '';
        }
    }

    /**
     * Escape HTML to prevent XSS
     * @param {string} text - Text to escape
     * @returns {string} Escaped text
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Initialize the application
     */
    initialize() {
        // Check server health on startup
        window.apiClient.checkHealth().then(health => {
            if (health.status === 'healthy') {
                this.showMessage('Application ready!', 'success');
            } else {
                this.showMessage('Server connection issues detected.', 'warning');
            }
        });
    }
}

// Export for use in other modules
window.UiManager = UiManager;