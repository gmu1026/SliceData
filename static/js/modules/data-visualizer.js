/**
 * Data visualization module for rendering JSON/CSV data as interactive elements
 */
class DataVisualizer {
    constructor() {
        this.currentData = null;
    }

    /**
     * Display data in the viewer
     * @param {Object|Array} data - The data to display
     * @param {string} dataType - Type of data (json/csv)
     */
    displayData(data, dataType) {
        this.currentData = data;
        const viewer = document.getElementById('data-viewer');
        const dataSection = document.getElementById('data-section');
        
        viewer.innerHTML = this.generateDataHTML(data, '');
        dataSection.style.display = 'block';
        
        // Add click listeners to keys
        this.addKeyClickListeners();
    }

    /**
     * Generate HTML for data visualization (recursive)
     * @param {*} data - Data to render
     * @param {string} basePath - Current path in the data structure
     * @returns {string} HTML string
     */
    generateDataHTML(data, basePath) {
        if (Array.isArray(data)) {
            let html = '<div class="json-array">[<div style="margin-left: 20px;">';
            data.slice(0, 5).forEach((item, index) => { // Show only first 5 items for preview
                const currentPath = basePath ? `${basePath}.${index}` : `${index}`;
                html += `<div><span class="array-index">${index}: </span>${this.generateDataHTML(item, currentPath)}</div>`;
            });
            if (data.length > 5) {
                html += `<div class="text-muted">... and ${data.length - 5} more items</div>`;
            }
            html += '</div>]</div>';
            return html;
        } else if (typeof data === 'object' && data !== null) {
            let html = '<div class="json-object">{<div style="margin-left: 20px;">';
            const keys = Object.keys(data).slice(0, 10); // Show only first 10 keys
            keys.forEach(key => {
                const currentPath = basePath ? `${basePath}.${key}` : key;
                const value = data[key];
                html += `<div>`;
                html += `<span class="json-key" data-path="${currentPath}" title="Click to select this field">"${key}"</span>: `;
                html += `${this.generateDataHTML(value, currentPath)}`;
                html += `</div>`;
            });
            if (Object.keys(data).length > 10) {
                html += `<div class="text-muted">... and ${Object.keys(data).length - 10} more fields</div>`;
            }
            html += '</div>}</div>';
            return html;
        } else {
            const displayValue = typeof data === 'string' ? `"${data}"` : String(data);
            return `<span class="json-value">${this.escapeHtml(displayValue)}</span>`;
        }
    }

    /**
     * Add click event listeners to clickable keys
     */
    addKeyClickListeners() {
        document.querySelectorAll('.json-key').forEach(keyElement => {
            keyElement.addEventListener('click', (e) => {
                e.stopPropagation();
                const path = keyElement.getAttribute('data-path');
                if (window.pathManager) {
                    window.pathManager.togglePathSelection(path, keyElement);
                }
            });
        });
    }

    /**
     * Escape HTML characters to prevent XSS
     * @param {string} text - Text to escape
     * @returns {string} Escaped text
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Get current data
     * @returns {*} Current data
     */
    getCurrentData() {
        return this.currentData;
    }
}

// Export for use in other modules
window.DataVisualizer = DataVisualizer;