/**
 * StorageEngine.js
 * Handles IndexedDB, localStorage, and offline persistence
 */

class StorageEngine {
    constructor() {
        this.db = null;
        this.dbName = 'SpotifyUltraZenithDB';
        this.dbVersion = 1;
        this.storeName = 'tracks';
        this.playlistStore = 'playlists';
    }

    /**
     * Initialize IndexedDB
     * @returns {Promise} Promise that resolves when DB is ready
     */
    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.dbVersion);

            request.onerror = () => {
                console.error('Failed to open database:', request.error);
                reject(request.error);
            };

            request.onsuccess = () => {
                this.db = request.result;
                console.log('StorageEngine initialized successfully');
                resolve();
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // Create tracks store
                if (!db.objectStoreNames.contains(this.storeName)) {
                    const trackStore = db.createObjectStore(this.storeName, { keyPath: 'id' });
                    trackStore.createIndex('title', 'title', { unique: false });
                    trackStore.createIndex('artist', 'artist', { unique: false });
                }

                // Create playlists store
                if (!db.objectStoreNames.contains(this.playlistStore)) {
                    const playlistStore = db.createObjectStore(this.playlistStore, { keyPath: 'id' });
                    playlistStore.createIndex('name', 'name', { unique: false });
                }

                // Create settings store
                if (!db.objectStoreNames.contains('settings')) {
                    db.createObjectStore('settings', { keyPath: 'key' });
                }

                console.log('Database upgrade complete');
            };
        });
    }

    /**
     * Save track blob to IndexedDB for offline playback
     * @param {number|string} id - Track ID
     * @param {Blob} blob - Audio blob
     * @returns {Promise} Promise that resolves when saved
     */
    async saveTrackBlob(id, blob) {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.storeName], 'readwrite');
            const store = transaction.objectStore(this.storeName);

            const trackData = {
                id: id,
                blob: blob,
                timestamp: Date.now(),
                size: blob.size
            };

            const request = store.put(trackData);

            request.onsuccess = () => {
                console.log(`Track ${id} saved to offline storage`);
                resolve();
            };

            request.onerror = () => {
                console.error('Failed to save track:', request.error);
                reject(request.error);
            };
        });
    }

    /**
     * Get track blob from IndexedDB
     * @param {number|string} id - Track ID
     * @returns {Promise<Blob|null>} Track blob or null if not found
     */
    async getTrackBlob(id) {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.storeName], 'readonly');
            const store = transaction.objectStore(this.storeName);
            const request = store.get(id);

            request.onsuccess = () => {
                const result = request.result;
                resolve(result ? result.blob : null);
            };

            request.onerror = () => {
                console.error('Failed to get track:', request.error);
                reject(request.error);
            };
        });
    }

    /**
     * Check if track is available offline
     * @param {number|string} id - Track ID
     * @returns {Promise<boolean>} True if track is available
     */
    async hasTrack(id) {
        const blob = await this.getTrackBlob(id);
        return blob !== null;
    }

    /**
     * Delete track from offline storage
     * @param {number|string} id - Track ID
     * @returns {Promise} Promise that resolves when deleted
     */
    async deleteTrackBlob(id) {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.storeName], 'readwrite');
            const store = transaction.objectStore(this.storeName);
            const request = store.delete(id);

            request.onsuccess = () => {
                console.log(`Track ${id} deleted from offline storage`);
                resolve();
            };

            request.onerror = () => {
                console.error('Failed to delete track:', request.error);
                reject(request.error);
            };
        });
    }

    /**
     * Get all offline tracks
     * @returns {Promise<Array>} Array of track metadata
     */
    async getAllOfflineTracks() {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.storeName], 'readonly');
            const store = transaction.objectStore(this.storeName);
            const request = store.getAll();

            request.onsuccess = () => {
                const tracks = request.result.map(item => ({
                    id: item.id,
                    size: item.size,
                    timestamp: item.timestamp
                }));
                resolve(tracks);
            };

            request.onerror = () => {
                console.error('Failed to get tracks:', request.error);
                reject(request.error);
            };
        });
    }

    /**
     * Save user settings to localStorage
     * @param {Object} settings - Settings object
     */
    saveSettings(settings) {
        try {
            localStorage.setItem('zenithSettings', JSON.stringify(settings));
        } catch (error) {
            console.error('Failed to save settings:', error);
        }
    }

    /**
     * Load user settings from localStorage
     * @returns {Object} Settings object
     */
    loadSettings() {
        try {
            const settings = localStorage.getItem('zenithSettings');
            return settings ? JSON.parse(settings) : {};
        } catch (error) {
            console.error('Failed to load settings:', error);
            return {};
        }
    }

    /**
     * Save playlist to localStorage
     * @param {string} name - Playlist name
     * @param {Array} tracks - Array of track IDs
     */
    savePlaylist(name, tracks) {
        try {
            const playlists = this.loadPlaylists();
            playlists[name] = tracks;
            localStorage.setItem('zenithPlaylists', JSON.stringify(playlists));
        } catch (error) {
            console.error('Failed to save playlist:', error);
        }
    }

    /**
     * Load all playlists from localStorage
     * @returns {Object} Playlists object
     */
    loadPlaylists() {
        try {
            const playlists = localStorage.getItem('zenithPlaylists');
            return playlists ? JSON.parse(playlists) : {};
        } catch (error) {
            console.error('Failed to load playlists:', error);
            return {};
        }
    }

    /**
     * Save current playback state
     * @param {Object} state - Playback state
     */
    savePlaybackState(state) {
        try {
            localStorage.setItem('zenithPlaybackState', JSON.stringify(state));
        } catch (error) {
            console.error('Failed to save playback state:', error);
        }
    }

    /**
     * Load playback state
     * @returns {Object} Playback state
     */
    loadPlaybackState() {
        try {
            const state = localStorage.getItem('zenithPlaybackState');
            return state ? JSON.parse(state) : null;
        } catch (error) {
            console.error('Failed to load playback state:', error);
            return null;
        }
    }

    /**
     * Clear all offline data
     * @returns {Promise} Promise that resolves when cleared
     */
    async clearOfflineData() {
        if (!this.db) await this.init();

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.storeName], 'readwrite');
            const store = transaction.objectStore(this.storeName);
            const request = store.clear();

            request.onsuccess = () => {
                console.log('All offline data cleared');
                resolve();
            };

            request.onerror = () => {
                console.error('Failed to clear offline data:', request.error);
                reject(request.error);
            };
        });
    }

    /**
     * Get storage usage information
     * @returns {Promise<Object>} Storage usage info
     */
    async getStorageInfo() {
        const offlineTracks = await this.getAllOfflineTracks();
        const totalSize = offlineTracks.reduce((sum, track) => sum + track.size, 0);

        return {
            trackCount: offlineTracks.length,
            totalSize: totalSize,
            totalSizeFormatted: this.formatBytes(totalSize)
        };
    }

    /**
     * Format bytes to human readable string
     * @param {number} bytes - Bytes to format
     * @returns {string} Formatted string
     */
    formatBytes(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    /**
     * Register service worker for PWA
     */
    registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js')
                .then(registration => {
                    console.log('ServiceWorker registered:', registration.scope);
                })
                .catch(error => {
                    console.error('ServiceWorker registration failed:', error);
                });
        }
    }

    /**
     * Check if app is online
     * @returns {boolean} True if online
     */
    isOnline() {
        return navigator.onLine;
    }
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = StorageEngine;
}