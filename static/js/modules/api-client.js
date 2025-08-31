/**
 * API client module for handling server communication
 */
class ApiClient {
    constructor() {
        this.baseUrl = '';
    }

    /**
     * Upload data to server
     * @param {FormData} formData - Form data containing file or text
     * @returns {Promise<Object>} API response
     */
    async uploadData(formData) {
        try {
            window.uiManager?.showLoading(true);
            window.uiManager?.clearMessage();
            
            const response = await fetch('/upload', {
                method: 'POST',
                body: formData
            });
            
            const result = await response.json();
            
            if (!response.ok) {
                throw new Error(result.error?.message || 'Upload failed');
            }
            
            return result;
        } catch (error) {
            throw error;
        } finally {
            window.uiManager?.showLoading(false);
        }
    }

    /**
     * Extract data with filters
     * @param {Array} filters - Array of filter configurations
     * @returns {Promise<Object>} API response
     */
    async extractData(filters = []) {
        try {
            window.uiManager?.showLoading(true);
            
            const response = await fetch('/extract', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    filters: filters
                })
            });
            
            const result = await response.json();
            
            if (!response.ok) {
                throw new Error(result.error?.message || 'Extraction failed');
            }
            
            return result;
        } catch (error) {
            throw error;
        } finally {
            window.uiManager?.showLoading(false);
        }
    }

    /**
     * Clear server session
     * @returns {Promise<Object>} API response
     */
    async clearSession() {
        try {
            const response = await fetch('/clear-session', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                }
            });
            
            const result = await response.json();
            
            if (!response.ok) {
                throw new Error(result.error?.message || 'Failed to clear session');
            }
            
            return result;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Check server health
     * @returns {Promise<Object>} Health status
     */
    async checkHealth() {
        try {
            const response = await fetch('/health');
            return await response.json();
        } catch (error) {
            return { status: 'unhealthy', error: error.message };
        }
    }
}

// Export for use in other modules
window.ApiClient = ApiClient;