/**
 * App.js
 * Main application controller orchestrating all modules
 */

// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', () => {
    // Initialize the application
    window.zenithApp = new SpotifyUltraZenith();
    window.zenithApp.init();
});

/**
 * Main Application Class
 */
class SpotifyUltraZenith {
    constructor() {
        this.audioEngine = null;
        this.uiEngine = null;
        this.storageEngine = null;
        this.currentTrackIndex = 0;
        this.currentQueue = [];
        this.isShuffling = false;
        this.isRepeating = false;
        this.playlistId = '0Xp4X8X39WfoBeY2JAzmkc';

        // Data stores
        this.musicLibrary = [];
        this.playlists = [];
        this.quickItems = [];
    }

    /**
     * Initialize the application
     */
    async init() {
        console.log('Initializing Spotify Ultra Zenith...');

        // Load data
        this.loadData();

        // Initialize modules
        this.audioEngine = new AudioEngine();
        this.uiEngine = new UIEngine();
        this.storageEngine = new StorageEngine();

        // Initialize storage
        await this.storageEngine.init();

        // Initialize audio engine
        await this.audioEngine.init();

        // Set up event handlers
        this.setupEventHandlers();
        this.setupKeyboardShortcuts();
        this.setupServiceWorker();

        // Render UI
        this.renderAll();

        // Restore saved state
        this.restoreState();

        // Setup periodic lyrics update
        this.setupLyricsUpdate();

        console.log('Spotify Ultra Zenith initialized successfully!');
        this.uiEngine.showToast('✨ Welcome to Spotify Ultra Zenith! ✨');
    }

    /**
     * Load all data from JSON or local storage
     */
    loadData() {
        // Music Library (10 tracks for demo)
        this.musicLibrary = [
            {
                id: 1, title: "Midnight Pulse", artist: "Ahmad Khan", duration: 235, albumArt: "https://picsum.photos/300/300?random=1", genre: "Electronic", bpm: 128, lyrics: [
                    { time: 0, text: "In the midnight hour..." },
                    { time: 30, text: "Pulse rising high..." },
                    { time: 60, text: "Feel the beat inside..." },
                    { time: 90, text: "Let the rhythm take control..." }
                ]
            },
            {
                id: 2, title: "Neon Dreams", artist: "Zenith Collective", duration: 312, albumArt: "https://picsum.photos/300/300?random=2", genre: "Synthwave", bpm: 115, lyrics: [
                    { time: 0, text: "Neon lights calling..." },
                    { time: 45, text: "Dreams in the city..." },
                    { time: 90, text: "Running through the night..." }
                ]
            },
            {
                id: 3, title: "Eternal Flow", artist: "Luna Wave", duration: 278, albumArt: "https://picsum.photos/300/300?random=3", genre: "House", bpm: 140, lyrics: [
                    { time: 0, text: "Flow like water..." },
                    { time: 25, text: "Eternal motion..." },
                    { time: 55, text: "Never ending journey..." }
                ]
            },
            {
                id: 4, title: "Starlight Echo", artist: "Cosmic Drift", duration: 345, albumArt: "https://picsum.photos/300/300?random=4", genre: "Ambient", bpm: 95, lyrics: [
                    { time: 0, text: "Stars above..." },
                    { time: 60, text: "Echo through time..." },
                    { time: 120, text: "Infinite space..." }
                ]
            },
            {
                id: 5, title: "Bass Cascade", artist: "Subsonic", duration: 298, albumArt: "https://picsum.photos/300/300?random=5", genre: "Drum & Bass", bpm: 150, lyrics: [
                    { time: 0, text: "Feel the bass..." },
                    { time: 20, text: "Cascade of sound..." },
                    { time: 50, text: "Drop it now..." }
                ]
            },
            {
                id: 6, title: "Horizon Line", artist: "Ahmad Khan", duration: 267, albumArt: "https://picsum.photos/300/300?random=6", genre: "Deep House", bpm: 122, lyrics: [
                    { time: 0, text: "On the horizon..." },
                    { time: 40, text: "Line of dreams..." }
                ]
            },
            {
                id: 7, title: "Velocity", artist: "Speed Demon", duration: 223, albumArt: "https://picsum.photos/300/300?random=7", genre: "Drum & Bass", bpm: 175, lyrics: [
                    { time: 0, text: "Moving fast..." },
                    { time: 15, text: "Velocity rising..." }
                ]
            },
            {
                id: 8, title: "Aurora Borealis", artist: "Northern Lights", duration: 412, albumArt: "https://picsum.photos/300/300?random=8", genre: "Chillout", bpm: 88, lyrics: [
                    { time: 0, text: "Northern lights..." },
                    { time: 55, text: "Colors in the sky..." }
                ]
            },
            {
                id: 9, title: "Digital Love", artist: "Cyber Heart", duration: 256, albumArt: "https://picsum.photos/300/300?random=9", genre: "Electro", bpm: 130, lyrics: [
                    { time: 0, text: "Digital connection..." },
                    { time: 35, text: "Love in binary..." }
                ]
            },
            {
                id: 10, title: "Infinite Horizon", artist: "Zenith", duration: 389, albumArt: "https://picsum.photos/300/300?random=10", genre: "Progressive", bpm: 105, lyrics: [
                    { time: 0, text: "Beyond the horizon..." },
                    { time: 50, text: "Infinite possibilities..." }
                ]
            }
        ];

        // Playlists
        this.playlists = [
            { id: 'liked', title: "Liked Songs", count: "128 songs", icon: "❤️", isLiked: true },
            { id: 1, title: "Electronic Mix", count: "45 songs", icon: "🎧" },
            { id: 2, title: "Workout Beats", count: "32 songs", icon: "💪" },
            { id: 3, title: "Chill Vibes", count: "56 songs", icon: "🌊" },
            { id: 4, title: "Road Trip", count: "23 songs", icon: "🚗" },
            { id: 5, title: "Study Focus", count: "67 songs", icon: "📚" },
            { id: 6, title: "Party Hits", count: "89 songs", icon: "🎉" }
        ];

        // Quick Access Items
        this.quickItems = [
            { title: "Gym Rap Playlist 💪", desc: "High intensity beats" },
            { title: "Chill Lofi Beats", desc: "Study & relax" },
            { title: "Electronic Dance", desc: "Festival hits" },
            { title: "Rock Classics", desc: "Legends only" }
        ];

        // Initialize queue with all tracks
        this.currentQueue = [...this.musicLibrary];
    }

    /**
     * Render all UI components
     */
    renderAll() {
        this.uiEngine.renderLibrary(this.playlists);
        this.uiEngine.renderQuickGrid(this.quickItems);
        this.uiEngine.renderRecommendations(this.musicLibrary);
    }

    /**
     * Set up event handlers for UI interactions
     */
    setupEventHandlers() {
        // Playback controls
        const playPauseBtn = document.getElementById('playPauseBtn');
        const prevBtn = document.getElementById('prevBtn');
        const nextBtn = document.getElementById('nextBtn');
        const shuffleBtn = document.getElementById('shuffleBtn');
        const repeatBtn = document.getElementById('repeatBtn');
        const seekBar = document.getElementById('seekBar');
        const volumeSlider = document.getElementById('volumeSlider');
        const likeButton = document.getElementById('likeButton');
        const miniLikeBtn = document.getElementById('miniLikeBtn');
        const globalSearch = document.getElementById('globalSearch');
        const modeBtns = document.querySelectorAll('.mode-btn');
        const spotlightOverlay = document.getElementById('spotlightOverlay');
        const closeSpotlight = document.getElementById('closeSpotlight');
        const spotlightInput = document.getElementById('spotlightInput');

        // Play/Pause
        if (playPauseBtn) {
            playPauseBtn.onclick = () => this.togglePlayPause();
        }

        // Previous track
        if (prevBtn) {
            prevBtn.onclick = () => this.playPrevious();
        }

        // Next track
        if (nextBtn) {
            nextBtn.onclick = () => this.playNext();
        }

        // Shuffle
        if (shuffleBtn) {
            shuffleBtn.onclick = () => this.toggleShuffle();
        }

        // Repeat
        if (repeatBtn) {
            repeatBtn.onclick = () => this.toggleRepeat();
        }

        // Seek bar
        if (seekBar) {
            seekBar.onclick = (e) => {
                const rect = seekBar.getBoundingClientRect();
                const percent = (e.clientX - rect.left) / rect.width;
                const seekTime = percent * this.audioEngine.getDuration();
                this.audioEngine.seek(seekTime);
            };
        }

        // Volume control
        if (volumeSlider) {
            volumeSlider.onclick = (e) => {
                const rect = volumeSlider.getBoundingClientRect();
                const percent = (e.clientX - rect.left) / rect.width;
                const volume = Math.max(0, Math.min(100, percent * 100));
                this.audioEngine.setVolume(volume);
                this.uiEngine.updateVolume(volume);
            };
        }

        // Like button
        if (likeButton) {
            likeButton.onclick = () => {
                this.uiEngine.animateHeart(likeButton);
                this.uiEngine.showToast('❤️ Added to Liked Songs');
            };
        }

        if (miniLikeBtn) {
            miniLikeBtn.onclick = () => {
                this.uiEngine.animateHeart(miniLikeBtn);
                this.uiEngine.showToast('❤️ Added to Liked Songs');
            };
        }

        // Search functionality
        if (globalSearch) {
            globalSearch.addEventListener('input', (e) => {
                const query = e.target.value.toLowerCase();
                const filtered = this.musicLibrary.filter(track =>
                    track.title.toLowerCase().includes(query) ||
                    track.artist.toLowerCase().includes(query)
                );
                this.uiEngine.renderRecommendations(filtered);
            });
        }

        // Mode switching
        modeBtns.forEach(btn => {
            btn.onclick = () => {
                const mode = btn.dataset.mode;
                this.uiEngine.switchMode(mode);
                modeBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.uiEngine.showToast(`Switched to ${mode === 'spotify' ? 'Spotify' : 'Custom'} mode`);
            };
        });

        // Spotlight search
        if (spotlightOverlay && closeSpotlight) {
            closeSpotlight.onclick = () => {
                spotlightOverlay.classList.remove('active');
            };

            spotlightOverlay.onclick = (e) => {
                if (e.target === spotlightOverlay) {
                    spotlightOverlay.classList.remove('active');
                }
            };
        }

        if (spotlightInput) {
            spotlightInput.addEventListener('input', (e) => {
                const query = e.target.value.toLowerCase();
                const results = this.musicLibrary.filter(track =>
                    track.title.toLowerCase().includes(query) ||
                    track.artist.toLowerCase().includes(query)
                );
                this.uiEngine.renderSpotlightResults(results);
            });
        }

        // Recommendation card clicks
        document.addEventListener('click', (e) => {
            const recCard = e.target.closest('.rec-card');
            if (recCard && recCard.dataset.track) {
                try {
                    const track = JSON.parse(recCard.dataset.track);
                    const index = this.musicLibrary.findIndex(t => t.id === track.id);
                    if (index !== -1) {
                        this.playTrack(index);
                    }
                } catch (err) {
                    console.error('Failed to parse track data:', err);
                }
            }
        });

        // Audio engine callbacks
        this.audioEngine.onTimeUpdate = (current, duration) => {
            this.uiEngine.updateProgress(current, duration);
        };

        this.audioEngine.onTrackEnd = () => {
            if (this.isRepeating) {
                this.playTrack(this.currentTrackIndex);
            } else {
                this.playNext();
            }
        };

        this.audioEngine.onVolumeChange = (volume) => {
            this.uiEngine.updateVolume(volume);
        };
    }

    /**
     * Set up global keyboard shortcuts
     */
    setupKeyboardShortcuts() {
        window.addEventListener('keydown', (e) => {
            // Space: Play/Pause
            if (e.code === 'Space') {
                e.preventDefault();
                this.togglePlayPause();
            }

            // L: Like
            if (e.code === 'KeyL') {
                e.preventDefault();
                const likeBtn = document.getElementById('likeButton');
                if (likeBtn) {
                    this.uiEngine.animateHeart(likeBtn);
                    this.uiEngine.showToast('❤️ Added to Liked Songs');
                }
            }

            // /: Focus search
            if (e.code === 'Slash') {
                e.preventDefault();
                const searchInput = document.getElementById('globalSearch');
                if (searchInput) searchInput.focus();
            }

            // M: Mute
            if (e.code === 'KeyM') {
                e.preventDefault();
                this.audioEngine.toggleMute();
            }

            // Left Arrow: Seek backward 5 seconds
            if (e.code === 'ArrowLeft') {
                e.preventDefault();
                const newTime = this.audioEngine.getCurrentTime() - 5;
                this.audioEngine.seek(Math.max(0, newTime));
            }

            // Right Arrow: Seek forward 5 seconds
            if (e.code === 'ArrowRight') {
                e.preventDefault();
                const newTime = this.audioEngine.getCurrentTime() + 5;
                const duration = this.audioEngine.getDuration();
                this.audioEngine.seek(Math.min(duration, newTime));
            }

            // Cmd/Ctrl + K: Spotlight search
            if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') {
                e.preventDefault();
                const spotlight = document.getElementById('spotlightOverlay');
                if (spotlight) {
                    spotlight.classList.add('active');
                    const spotlightInput = document.getElementById('spotlightInput');
                    if (spotlightInput) spotlightInput.focus();
                }
            }

            // Escape: Close spotlight
            if (e.code === 'Escape') {
                const spotlight = document.getElementById('spotlightOverlay');
                if (spotlight && spotlight.classList.contains('active')) {
                    spotlight.classList.remove('active');
                }
            }
        });
    }

    /**
     * Set up periodic lyrics update
     */
    setupLyricsUpdate() {
        setInterval(() => {
            if (this.audioEngine.isPlaying && this.audioEngine.currentTrack) {
                const currentTime = this.audioEngine.getCurrentTime();
                const track = this.audioEngine.currentTrack;
                if (track && track.lyrics) {
                    this.uiEngine.updateLyrics(track.lyrics, currentTime);
                }
            }
        }, 100);
    }

    /**
     * Register service worker for PWA
     */
    setupServiceWorker() {
        this.storageEngine.registerServiceWorker();
    }

    /**
     * Restore saved state from storage
     */
    restoreState() {
        const settings = this.storageEngine.loadSettings();
        if (settings.volume) {
            this.audioEngine.setVolume(settings.volume);
            this.uiEngine.updateVolume(settings.volume);
        }

        const playbackState = this.storageEngine.loadPlaybackState();
        if (playbackState && playbackState.trackId) {
            const trackIndex = this.musicLibrary.findIndex(t => t.id === playbackState.trackId);
            if (trackIndex !== -1) {
                this.playTrack(trackIndex);
                if (playbackState.time) {
                    setTimeout(() => {
                        this.audioEngine.seek(playbackState.time);
                    }, 500);
                }
            }
        }
    }

    /**
     * Save current state to storage
     */
    saveState() {
        const settings = {
            volume: this.audioEngine.volume
        };
        this.storageEngine.saveSettings(settings);

        if (this.audioEngine.currentTrack) {
            const playbackState = {
                trackId: this.audioEngine.currentTrack.id,
                time: this.audioEngine.getCurrentTime()
            };
            this.storageEngine.savePlaybackState(playbackState);
        }
    }

    /**
     * Play a track by index
     * @param {number} index - Track index in queue
     */
    playTrack(index) {
        if (index < 0 || index >= this.currentQueue.length) return;

        this.currentTrackIndex = index;
        const track = this.currentQueue[index];

        this.audioEngine.loadTrack(track);
        this.audioEngine.play();
        this.uiEngine.updateNowPlaying(track);
        this.uiEngine.updatePlayButton(true);
        this.saveState();
    }

    /**
     * Play next track in queue
     */
    playNext() {
        if (this.isShuffling) {
            const randomIndex = Math.floor(Math.random() * this.currentQueue.length);
            this.playTrack(randomIndex);
        } else {
            const nextIndex = (this.currentTrackIndex + 1) % this.currentQueue.length;
            this.playTrack(nextIndex);
        }
    }

    /**
     * Play previous track in queue
     */
    playPrevious() {
        if (this.isShuffling) {
            const randomIndex = Math.floor(Math.random() * this.currentQueue.length);
            this.playTrack(randomIndex);
        } else {
            const prevIndex = (this.currentTrackIndex - 1 + this.currentQueue.length) % this.currentQueue.length;
            this.playTrack(prevIndex);
        }
    }

    /**
     * Toggle play/pause
     */
    togglePlayPause() {
        const isPlaying = this.audioEngine.togglePlay();
        this.uiEngine.updatePlayButton(isPlaying);
    }

    /**
     * Toggle shuffle mode
     */
    toggleShuffle() {
        this.isShuffling = !this.isShuffling;
        const shuffleBtn = document.getElementById('shuffleBtn');
        if (shuffleBtn) {
            if (this.isShuffling) {
                shuffleBtn.style.color = '#1DB954';
                this.uiEngine.showToast('🔀 Shuffle mode enabled');
            } else {
                shuffleBtn.style.color = '';
                this.uiEngine.showToast('🔀 Shuffle mode disabled');
            }
        }
    }

    /**
     * Toggle repeat mode
     */
    toggleRepeat() {
        this.isRepeating = !this.isRepeating;
        const repeatBtn = document.getElementById('repeatBtn');
        if (repeatBtn) {
            if (this.isRepeating) {
                repeatBtn.style.color = '#1DB954';
                this.uiEngine.showToast('🔁 Repeat mode enabled');
            } else {
                repeatBtn.style.color = '';
                this.uiEngine.showToast('🔁 Repeat mode disabled');
            }
        }
    }
}