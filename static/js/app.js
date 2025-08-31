/**
 * Main application entry point
 * Initializes all modules and manages application lifecycle
 */
class JsonCsvExtractorApp {
    constructor() {
        this.modules = {
            apiClient: null,
            dataVisualizer: null,
            pathManager: null,
            exportManager: null,
            uiManager: null
        };
    }

    /**
     * Initialize the application
     */
    async init() {
        try {
            // Initialize modules
            this.modules.apiClient = new ApiClient();
            this.modules.dataVisualizer = new DataVisualizer();
            this.modules.pathManager = new PathManager();
            this.modules.exportManager = new ExportManager();
            this.modules.uiManager = new UiManager();

            // Make modules globally available for backward compatibility
            window.apiClient = this.modules.apiClient;
            window.dataVisualizer = this.modules.dataVisualizer;
            window.pathManager = this.modules.pathManager;
            window.exportManager = this.modules.exportManager;
            window.uiManager = this.modules.uiManager;

            // Initialize UI
            this.modules.uiManager.initialize();

            console.log('JSON/CSV Extractor App initialized successfully');
        } catch (error) {
            console.error('Failed to initialize application:', error);
            this.showFallbackError();
        }
    }

    /**
     * Show fallback error message if app fails to initialize
     */
    showFallbackError() {
        const messageArea = document.getElementById('message-area');
        if (messageArea) {
            messageArea.innerHTML = `
                <div class="error">
                    Failed to initialize the application. Please refresh the page and try again.
                </div>
            `;
        }
    }

    /**
     * Clean up resources
     */
    destroy() {
        // Clean up any resources if needed
        Object.keys(this.modules).forEach(key => {
            this.modules[key] = null;
        });
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new JsonCsvExtractorApp();
    window.app.init();
});

// Legacy function support for inline event handlers
// These will be removed once HTML is fully updated
window.switchTab = function(tabName) {
    if (window.uiManager) {
        window.uiManager.switchTab(tabName);
    }
};

window.processTextData = function() {
    if (window.uiManager) {
        window.uiManager.processTextData();
    }
};

window.extractData = function() {
    if (window.uiManager) {
        window.uiManager.extractData();
    }
};

window.clearFilters = function() {
    if (window.uiManager) {
        window.uiManager.clearFilters();
    }
};

window.toggleJsonView = function() {
    if (window.uiManager) {
        window.uiManager.toggleJsonView();
    }
};