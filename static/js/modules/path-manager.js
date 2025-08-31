/**
 * Path management module for handling data field selection and filtering
 */
class PathManager {
    constructor() {
        this.selectedPaths = [];
    }

    /**
     * Toggle path selection
     * @param {string} path - The path to toggle
     * @param {HTMLElement} element - The clicked element
     */
    togglePathSelection(path, element) {
        const normalizedPath = this.normalizePathForBulkOperation(path);
        const existingIndex = this.selectedPaths.findIndex(p => p.normalizedPath === normalizedPath);
        
        if (existingIndex >= 0) {
            // Remove existing path
            this.selectedPaths.splice(existingIndex, 1);
            this.updateElementSelection(normalizedPath, false);
        } else {
            // Add new path
            this.selectedPaths.push({
                path: path,
                normalizedPath: normalizedPath,
                extract: true,
                condition: null
            });
            this.updateElementSelection(normalizedPath, true);
        }
        
        this.updateSelectedPaths();
    }

    /**
     * Update visual selection state for elements with the same normalized path
     * @param {string} normalizedPath - The normalized path
     * @param {boolean} selected - Whether to select or deselect
     */
    updateElementSelection(normalizedPath, selected) {
        document.querySelectorAll('.json-key').forEach(el => {
            const elPath = el.getAttribute('data-path');
            if (this.normalizePathForBulkOperation(elPath) === normalizedPath) {
                el.classList.toggle('selected', selected);
            }
        });
    }

    /**
     * Convert array indices to wildcards for bulk operations
     * @param {string} path - Original path
     * @returns {string} Normalized path with wildcards
     */
    normalizePathForBulkOperation(path) {
        return path.replace(/\.\d+\./g, '.*.').replace(/^\d+\./, '*.').replace(/\.\d+$/, '.*');
    }

    /**
     * Update the selected paths UI
     */
    updateSelectedPaths() {
        const container = document.getElementById('selected-paths');
        const filtersSection = document.getElementById('filters-section');
        
        if (this.selectedPaths.length === 0) {
            filtersSection.style.display = 'none';
            return;
        }
        
        filtersSection.style.display = 'block';
        
        let html = '<div class="info-banner"><strong>💡 Selected fields will be extracted from all matching records</strong></div>';
        
        this.selectedPaths.forEach((pathConfig, index) => {
            const allValues = this.getAllValuesAtNormalizedPath(
                window.dataVisualizer?.getCurrentData(), 
                pathConfig.normalizedPath
            );
            const sampleValue = allValues.length > 0 ? allValues[0] : undefined;
            
            html += this.generateFilterItemHTML(pathConfig, index, sampleValue, allValues);
        });
        
        container.innerHTML = html;
    }

    /**
     * Generate HTML for a single filter item
     * @param {Object} pathConfig - Path configuration
     * @param {number} index - Index in selectedPaths array
     * @param {*} sampleValue - Sample value for preview
     * @param {Array} allValues - All values found
     * @returns {string} HTML string
     */
    generateFilterItemHTML(pathConfig, index, sampleValue, allValues) {
        return `
            <div class="filter-item fade-in">
                <div class="path-display">Pattern: ${pathConfig.normalizedPath}</div>
                <div class="small text-muted">Example path: ${pathConfig.path}</div>
                <div class="mt-2">Sample value: <code>${JSON.stringify(sampleValue)}</code></div>
                <div class="small text-muted">
                    Found ${allValues.length} value(s)
                    ${allValues.length > 3 ? `(showing first 3: ${allValues.slice(0,3).map(v => JSON.stringify(v)).join(', ')}...)` : 
                      `(${allValues.map(v => JSON.stringify(v)).join(', ')})`}
                </div>
                <div class="filter-controls">
                    <label>
                        <input type="checkbox" ${pathConfig.extract ? 'checked' : ''} 
                               onchange="window.pathManager.updatePathExtract(${index}, this.checked)"> 
                        Extract this field
                    </label>
                    <br>
                    <label>Filter condition (optional):</label>
                    <select onchange="window.pathManager.updateConditionOperator(${index}, this.value)">
                        <option value="">No filter (extract from all records)</option>
                        <option value="==" ${pathConfig.condition?.operator === '==' ? 'selected' : ''}>Equals (==)</option>
                        <option value="!=" ${pathConfig.condition?.operator === '!=' ? 'selected' : ''}>Not equals (!=)</option>
                        <option value=">" ${pathConfig.condition?.operator === '>' ? 'selected' : ''}>Greater than (&gt;)</option>
                        <option value="<" ${pathConfig.condition?.operator === '<' ? 'selected' : ''}>Less than (&lt;)</option>
                        <option value=">=" ${pathConfig.condition?.operator === '>=' ? 'selected' : ''}>Greater or equal (&gt;=)</option>
                        <option value="<=" ${pathConfig.condition?.operator === '<=' ? 'selected' : ''}>Less or equal (&lt;=)</option>
                        <option value="contains" ${pathConfig.condition?.operator === 'contains' ? 'selected' : ''}>Contains</option>
                        <option value="not_contains" ${pathConfig.condition?.operator === 'not_contains' ? 'selected' : ''}>Does not contain</option>
                    </select>
                    <input type="text" placeholder="Condition value" 
                           value="${pathConfig.condition?.value || ''}"
                           onchange="window.pathManager.updateConditionValue(${index}, this.value)"
                           ${!pathConfig.condition ? 'disabled' : ''}>
                    <button class="btn btn-danger btn-sm" onclick="window.pathManager.removePath(${index})">Remove</button>
                </div>
            </div>
        `;
    }

    /**
     * Get all values matching a normalized path with wildcards
     * @param {*} data - Data to search in
     * @param {string} normalizedPath - Path with wildcards
     * @returns {Array} Array of matching values
     */
    getAllValuesAtNormalizedPath(data, normalizedPath) {
        const values = [];
        
        if (!data) return values;
        
        const extractValues = (current, pathParts, currentIndex) => {
            if (currentIndex >= pathParts.length) {
                if (current !== undefined) {
                    values.push(current);
                }
                return;
            }
            
            const part = pathParts[currentIndex];
            
            if (part === '*') {
                if (Array.isArray(current)) {
                    current.forEach(item => {
                        extractValues(item, pathParts, currentIndex + 1);
                    });
                } else if (typeof current === 'object' && current !== null) {
                    Object.values(current).forEach(item => {
                        extractValues(item, pathParts, currentIndex + 1);
                    });
                }
            } else {
                if (Array.isArray(current)) {
                    const index = parseInt(part);
                    if (!isNaN(index) && index < current.length) {
                        extractValues(current[index], pathParts, currentIndex + 1);
                    }
                } else if (typeof current === 'object' && current !== null && part in current) {
                    extractValues(current[part], pathParts, currentIndex + 1);
                }
            }
        };
        
        const pathParts = normalizedPath.split('.');
        
        if (Array.isArray(data)) {
            data.forEach(item => {
                extractValues(item, pathParts, 0);
            });
        } else {
            extractValues(data, pathParts, 0);
        }
        
        return values;
    }

    /**
     * Update path extraction setting
     * @param {number} index - Index in selectedPaths
     * @param {boolean} extract - Whether to extract this path
     */
    updatePathExtract(index, extract) {
        if (this.selectedPaths[index]) {
            this.selectedPaths[index].extract = extract;
        }
    }

    /**
     * Update condition operator
     * @param {number} index - Index in selectedPaths
     * @param {string} operator - The operator to use
     */
    updateConditionOperator(index, operator) {
        if (this.selectedPaths[index]) {
            if (operator) {
                this.selectedPaths[index].condition = {
                    operator: operator,
                    value: this.selectedPaths[index].condition?.value || ''
                };
            } else {
                this.selectedPaths[index].condition = null;
            }
            this.updateSelectedPaths();
        }
    }

    /**
     * Update condition value
     * @param {number} index - Index in selectedPaths
     * @param {string} value - The condition value
     */
    updateConditionValue(index, value) {
        if (this.selectedPaths[index] && this.selectedPaths[index].condition) {
            this.selectedPaths[index].condition.value = value;
        }
    }

    /**
     * Remove a path from selection
     * @param {number} index - Index to remove
     */
    removePath(index) {
        if (index >= 0 && index < this.selectedPaths.length) {
            const pathConfig = this.selectedPaths[index];
            const normalizedPath = pathConfig.normalizedPath;
            
            this.selectedPaths.splice(index, 1);
            this.updateElementSelection(normalizedPath, false);
            this.updateSelectedPaths();
        }
    }

    /**
     * Clear all selected paths
     */
    clearFilters() {
        this.selectedPaths = [];
        document.querySelectorAll('.json-key.selected').forEach(el => {
            el.classList.remove('selected');
        });
        this.updateSelectedPaths();
        document.getElementById('results-section').style.display = 'none';
    }

    /**
     * Get selected paths for API call
     * @returns {Array} Array of selected paths
     */
    getSelectedPaths() {
        return this.selectedPaths;
    }
}

// Export for use in other modules
window.PathManager = PathManager;