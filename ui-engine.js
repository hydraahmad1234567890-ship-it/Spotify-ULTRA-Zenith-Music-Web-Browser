/**
 * UIEngine.js
 * Handles all DOM manipulation, rendering, and visual effects
 */

class UIEngine {
    constructor() {
        this.currentMode = 'custom';
        this.currentTrack = null;
        this.animationFrame = null;
        this.lyricsData = [];
        this.toastQueue = [];
        this.elements = {};

        this.initElements();
    }

    /**
     * Initialize DOM element references
     */
    initElements() {
        this.elements = {
            atmosphereBg: document.getElementById('atmosphereBg'),
            libraryList: document.getElementById('libraryList'),
            globalSearch: document.getElementById('globalSearch'),
            quickGrid: document.getElementById('quickGrid'),
            recGrid: document.getElementById('recGrid'),
            currentAlbumArt: document.getElementById('currentAlbumArt'),
            currentSongTitle: document.getElementById('currentSongTitle'),
            currentArtist: document.getElementById('currentArtist'),
            lyricsContainer: document.getElementById('lyricsContainer'),
            miniArt: document.getElementById('miniArt'),
            miniTitle: document.getElementById('miniTitle'),
            miniArtist: document.getElementById('miniArtist'),
            seekFill: document.getElementById('seekFill'),
            currentTimeDisplay: document.getElementById('currentTimeDisplay'),
            durationDisplay: document.getElementById('durationDisplay'),
            volumeFill: document.getElementById('volumeFill'),
            toastContainer: document.getElementById('toastContainer'),
            spotifyEmbedContainer: document.getElementById('spotifyEmbedContainer')
        };
    }

    /**
     * Render library playlists
     * @param {Array} playlists - Array of playlist objects
     */
    renderLibrary(playlists) {
        if (!this.elements.libraryList) return;

        this.elements.libraryList.innerHTML = playlists.map(playlist => `
      <div class="playlist-card ${playlist.isLiked ? 'liked' : ''}" data-id="${playlist.id}" data-playlist="${playlist.title}">
        <div class="playlist-image">${playlist.icon || '📀'}</div>
        <div class="playlist-info">
          <div class="playlist-title">${this.escapeHtml(playlist.title)}</div>
          <div class="playlist-meta">${playlist.count || '0 songs'}</div>
        </div>
      </div>
    `).join('');
    }

    /**
     * Render quick access grid
     * @param {Array} items - Array of quick access items
     */
    renderQuickGrid(items) {
        if (!this.elements.quickGrid) return;

        this.elements.quickGrid.innerHTML = items.map(item => `
      <div class="quick-card" data-category="${item.title}">
        <div class="artwork"></div>
        <h3>${this.escapeHtml(item.title)}</h3>
        <p>${this.escapeHtml(item.desc)}</p>
      </div>
    `).join('');
    }

    /**
     * Render recommendation grid
     * @param {Array} tracks - Array of track objects
     */
    renderRecommendations(tracks) {
        if (!this.elements.recGrid) return;

        this.elements.recGrid.innerHTML = tracks.map(track => `
      <div class="rec-card" data-id="${track.id}" data-track='${JSON.stringify(track)}'>
        <div class="artwork-large" style="background: linear-gradient(135deg, #1DB954, #1ed760);"></div>
        <h4>${this.escapeHtml(track.title)}</h4>
        <p>${this.escapeHtml(track.artist)}</p>
      </div>
    `).join('');
    }

    /**
     * Update now playing section
     * @param {Object} track - Current track object
     */
    updateNowPlaying(track) {
        if (!track) return;

        this.currentTrack = track;

        if (this.elements.currentSongTitle) {
            this.elements.currentSongTitle.innerText = track.title;
        }
        if (this.elements.currentArtist) {
            this.elements.currentArtist.innerText = track.artist;
        }
        if (this.elements.miniTitle) {
            this.elements.miniTitle.innerText = track.title;
        }
        if (this.elements.miniArtist) {
            this.elements.miniArtist.innerText = track.artist;
        }
        if (this.elements.currentAlbumArt && track.albumArt) {
            this.elements.currentAlbumArt.src = track.albumArt;
        }

        // Update atmosphere with dominant color
        this.updateAtmosphere(track);

        // Update lyrics
        if (track.lyrics) {
            this.updateLyrics(track.lyrics, 0);
        }
    }

    /**
     * Update atmosphere background based on track colors
     * @param {Object} track - Current track object
     */
    updateAtmosphere(track) {
        // Extract dominant color from album art (simulated)
        // In production, use ColorThief or similar library
        const colors = ['#1DB954', '#2ecc71', '#27ae60', '#229954', '#1ed760'];
        const colorIndex = track.id % colors.length;
        const dominantColor = colors[colorIndex];

        if (this.elements.atmosphereBg) {
            this.elements.atmosphereBg.style.background = `radial-gradient(ellipse at 30% 40%, ${dominantColor}20, #0a0a0f)`;
        }
    }

    /**
     * Update lyrics display
     * @param {Array} lyrics - Array of lyric objects with time and text
     * @param {number} currentTime - Current playback time
     */
    updateLyrics(lyrics, currentTime) {
        if (!lyrics || !this.elements.lyricsContainer) return;

        this.lyricsData = lyrics;

        // Find active lyric line
        let activeIndex = -1;
        for (let i = lyrics.length - 1; i >= 0; i--) {
            if (currentTime >= lyrics[i].time) {
                activeIndex = i;
                break;
            }
        }

        // Render lyrics
        this.elements.lyricsContainer.innerHTML = lyrics.map((line, index) => `
      <div class="lyric-line ${index === activeIndex ? 'active' : ''}" data-time="${line.time}">
        ${this.escapeHtml(line.text)}
      </div>
    `).join('');

        // Scroll to active lyric
        if (activeIndex >= 0) {
            const activeElement = this.elements.lyricsContainer.children[activeIndex];
            if (activeElement) {
                activeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }

    /**
     * Update progress bar and time displays
     * @param {number} current - Current time in seconds
     * @param {number} duration - Total duration in seconds
     */
    updateProgress(current, duration) {
        if (!duration || isNaN(duration)) return;

        const percent = (current / duration) * 100;
        if (this.elements.seekFill) {
            this.elements.seekFill.style.width = `${percent}%`;
        }
        if (this.elements.currentTimeDisplay) {
            this.elements.currentTimeDisplay.innerText = this.formatTime(current);
        }
        if (this.elements.durationDisplay) {
            this.elements.durationDisplay.innerText = this.formatTime(duration);
        }
    }

    /**
     * Update volume display
     * @param {number} volume - Volume level (0-100)
     */
    updateVolume(volume) {
        if (this.elements.volumeFill) {
            this.elements.volumeFill.style.width = `${volume}%`;
        }
    }

    /**
     * Format time from seconds to MM:SS
     * @param {number} seconds - Time in seconds
     * @returns {string} Formatted time string
     */
    formatTime(seconds) {
        if (isNaN(seconds) || !isFinite(seconds)) return '0:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    /**
     * Switch between custom and Spotify modes
     * @param {string} mode - 'custom' or 'spotify'
     */
    switchMode(mode) {
        this.currentMode = mode;

        if (mode === 'spotify') {
            // Highlight Spotify mode
            if (this.elements.spotifyEmbedContainer) {
                this.elements.spotifyEmbedContainer.style.opacity = '1';
            }
            // Dim custom content
            const customElements = ['.quick-grid', '.recommendation-grid', '.shelf-header'];
            customElements.forEach(selector => {
                const elements = document.querySelectorAll(selector);
                elements.forEach(el => el.style.opacity = '0.6');
            });
        } else {
            // Restore custom content
            const customElements = ['.quick-grid', '.recommendation-grid', '.shelf-header'];
            customElements.forEach(selector => {
                const elements = document.querySelectorAll(selector);
                elements.forEach(el => el.style.opacity = '1');
            });
        }
    }

    /**
     * Show toast notification
     * @param {string} message - Notification message
     * @param {number} duration - Duration in milliseconds
     */
    showToast(message, duration = 3000) {
        if (!this.elements.toastContainer) return;

        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = message;

        this.elements.toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(-20px)';
            setTimeout(() => {
                if (toast.parentNode) toast.parentNode.removeChild(toast);
            }, 300);
        }, duration);
    }

    /**
     * Create loading shimmer effect on elements
     * @param {HTMLElement} element - Element to add loading effect
     */
    showLoading(element) {
        if (element) {
            element.classList.add('loading');
        }
    }

    /**
     * Remove loading effect
     * @param {HTMLElement} element - Element to remove loading effect
     */
    hideLoading(element) {
        if (element) {
            element.classList.remove('loading');
        }
    }

    /**
     * Render spotlight search results
     * @param {Array} results - Array of search results
     * @param {number} selectedIndex - Currently selected index
     */
    renderSpotlightResults(results, selectedIndex = 0) {
        const container = document.getElementById('spotlightResults');
        if (!container) return;

        if (results.length === 0) {
            container.innerHTML = '<div class="spotlight-item">No results found</div>';
            return;
        }

        container.innerHTML = results.map((result, index) => `
      <div class="spotlight-item ${index === selectedIndex ? 'selected' : ''}" data-id="${result.id}" data-index="${index}">
        <i class="fas fa-music"></i>
        <div>
          <div><strong>${this.escapeHtml(result.title)}</strong></div>
          <div style="font-size: 0.7rem; color: #b3b3b3;">${this.escapeHtml(result.artist)}</div>
        </div>
      </div>
    `).join('');
    }

    /**
     * Escape HTML to prevent XSS
     * @param {string} str - String to escape
     * @returns {string} Escaped string
     */
    escapeHtml(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    /**
     * Update play/pause button state
     * @param {boolean} isPlaying - Whether audio is playing
     */
    updatePlayButton(isPlaying) {
        const playBtn = document.getElementById('playPauseBtn');
        if (playBtn) {
            playBtn.innerHTML = isPlaying ? '<i class="fas fa-pause"></i>' : '<i class="fas fa-play"></i>';
        }
    }

    /**
     * Animate heart like button
     * @param {HTMLElement} button - Button element to animate
     */
    animateHeart(button) {
        if (!button) return;
        button.style.transform = 'scale(1.3)';
        setTimeout(() => {
            button.style.transform = '';
        }, 200);
    }

    /**
     * Create waveform visualization
     * @param {HTMLCanvasElement} canvas - Canvas element
     * @param {Uint8Array} data - Frequency data
     */
    drawWaveform(canvas, data) {
        if (!canvas || !data) return;

        const ctx = canvas.getContext('2d');
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;

        canvas.width = width;
        canvas.height = height;

        ctx.clearRect(0, 0, width, height);

        const barWidth = (width / data.length) * 2;
        let x = 0;

        for (let i = 0; i < data.length; i++) {
            const value = data[i] / 255;
            const barHeight = value * height;

            ctx.fillStyle = `hsl(${120 + value * 60}, 80%, 60%)`;
            ctx.fillRect(x, height - barHeight, barWidth - 1, barHeight);

            x += barWidth;
        }
    }

    /**
     * Clean up resources
     */
    destroy() {
        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
        }
    }
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = UIEngine;
}