/**
 * AudioEngine.js
 * Handles all audio playback, Web Audio API integration, and DSP processing
 */

class AudioEngine {
    constructor() {
        this.audioElement = null;
        this.audioContext = null;
        this.analyserNode = null;
        this.gainNode = null;
        this.biquadFilters = [];
        this.stereoPanner = null;
        this.isPlaying = false;
        this.currentTrack = null;
        this.volume = 70;
        this.onTimeUpdate = null;
        this.onTrackEnd = null;
        this.onVolumeChange = null;
    }

    /**
     * Initialize Audio Engine with Web Audio API
     */
    async init() {
        try {
            // Create audio context (will be suspended initially)
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();

            // Create audio element
            this.audioElement = new Audio();
            this.audioElement.crossOrigin = 'anonymous';

            // Create Web Audio nodes
            this.analyserNode = this.audioContext.createAnalyser();
            this.analyserNode.fftSize = 256;

            this.gainNode = this.audioContext.createGain();
            this.stereoPanner = this.audioContext.createStereoPanner();

            // Create 5-band equalizer filters
            const frequencies = [60, 250, 1000, 4000, 12000]; // Bass, Low Mid, Mid, High Mid, Treble
            for (let i = 0; i < 5; i++) {
                const filter = this.audioContext.createBiquadFilter();
                filter.type = 'peaking';
                filter.frequency.value = frequencies[i];
                filter.Q.value = 1;
                filter.gain.value = 0;
                this.biquadFilters.push(filter);
            }

            // Connect audio nodes
            const source = this.audioContext.createMediaElementSource(this.audioElement);

            // Connect: source -> filters -> gain -> panner -> analyser -> destination
            let currentNode = source;
            for (const filter of this.biquadFilters) {
                currentNode.connect(filter);
                currentNode = filter;
            }
            currentNode.connect(this.gainNode);
            this.gainNode.connect(this.stereoPanner);
            this.stereoPanner.connect(this.analyserNode);
            this.analyserNode.connect(this.audioContext.destination);

            // Set initial volume
            this.setVolume(this.volume);

            // Event listeners
            this.audioElement.addEventListener('timeupdate', () => {
                if (this.onTimeUpdate) {
                    this.onTimeUpdate(this.getCurrentTime(), this.getDuration());
                }
            });

            this.audioElement.addEventListener('ended', () => {
                if (this.onTrackEnd) this.onTrackEnd();
            });

            this.audioElement.addEventListener('play', () => {
                this.isPlaying = true;
                // Resume audio context if suspended
                if (this.audioContext.state === 'suspended') {
                    this.audioContext.resume();
                }
            });

            this.audioElement.addEventListener('pause', () => {
                this.isPlaying = false;
            });

            console.log('AudioEngine initialized successfully');
        } catch (error) {
            console.error('Failed to initialize AudioEngine:', error);
        }
    }

    /**
     * Load a track for playback
     * @param {Object} track - Track object with URL or source
     */
    loadTrack(track) {
        this.currentTrack = track;

        // Use track URL if available, otherwise use demo URL
        const audioUrl = track.audioUrl || track.url || `https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${track.id}.mp3`;
        this.audioElement.src = audioUrl;
        this.audioElement.load();

        // Reset progress
        this.isPlaying = false;
    }

    /**
     * Play current track
     */
    play() {
        if (!this.audioElement.src) return;

        this.audioElement.play().catch(error => {
            console.warn('Playback failed:', error);
            // Resume audio context and try again
            if (this.audioContext.state === 'suspended') {
                this.audioContext.resume().then(() => {
                    this.audioElement.play();
                });
            }
        });
        this.isPlaying = true;
    }

    /**
     * Pause current track
     */
    pause() {
        this.audioElement.pause();
        this.isPlaying = false;
    }

    /**
     * Toggle play/pause
     * @returns {boolean} New playing state
     */
    togglePlay() {
        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
        return this.isPlaying;
    }

    /**
     * Seek to specific time
     * @param {number} time - Time in seconds
     */
    seek(time) {
        if (this.audioElement && !isNaN(time) && isFinite(time)) {
            this.audioElement.currentTime = Math.max(0, Math.min(time, this.getDuration()));
        }
    }

    /**
     * Set volume level
     * @param {number} value - Volume from 0 to 100
     */
    setVolume(value) {
        this.volume = Math.max(0, Math.min(100, value));
        const volumeGain = this.volume / 100;
        if (this.gainNode) {
            this.gainNode.gain.value = volumeGain;
        }
        if (this.audioElement) {
            this.audioElement.volume = volumeGain;
        }
        if (this.onVolumeChange) {
            this.onVolumeChange(this.volume);
        }
    }

    /**
     * Mute/unmute audio
     * @returns {boolean} New mute state
     */
    toggleMute() {
        if (this.gainNode.gain.value === 0) {
            this.setVolume(this.volume || 70);
            return false;
        } else {
            this.volume = this.gainNode.gain.value * 100;
            this.setVolume(0);
            return true;
        }
    }

    /**
     * Set equalizer band gain
     * @param {number} band - Band index (0-4)
     * @param {number} gain - Gain in dB (-12 to 12)
     */
    setEQBand(band, gain) {
        if (this.biquadFilters[band]) {
            this.biquadFilters[band].gain.value = Math.max(-12, Math.min(12, gain));
        }
    }

    /**
     * Reset all equalizer bands to 0
     */
    resetEQ() {
        this.biquadFilters.forEach(filter => {
            filter.gain.value = 0;
        });
    }

    /**
     * Get current playback time
     * @returns {number} Time in seconds
     */
    getCurrentTime() {
        return this.audioElement ? this.audioElement.currentTime : 0;
    }

    /**
     * Get total duration of current track
     * @returns {number} Duration in seconds
     */
    getDuration() {
        return this.audioElement && !isNaN(this.audioElement.duration) ? this.audioElement.duration : 0;
    }

    /**
     * Get frequency data for visualization
     * @returns {Uint8Array} Frequency data array
     */
    getFrequencyData() {
        if (!this.analyserNode) return new Uint8Array(0);
        const dataArray = new Uint8Array(this.analyserNode.frequencyBinCount);
        this.analyserNode.getByteFrequencyData(dataArray);
        return dataArray;
    }

    /**
     * Get waveform data for visualization
     * @returns {Uint8Array} Waveform data array
     */
    getWaveformData() {
        if (!this.analyserNode) return new Uint8Array(0);
        const dataArray = new Uint8Array(this.analyserNode.frequencyBinCount);
        this.analyserNode.getByteTimeDomainData(dataArray);
        return dataArray;
    }

    /**
     * Crossfade to next track
     * @param {number} duration - Crossfade duration in seconds
     * @param {Function} callback - Callback when fade complete
     */
    crossfade(duration = 5, callback) {
        if (!this.gainNode) return callback && callback();

        const startGain = this.gainNode.gain.value;
        const startTime = this.audioContext.currentTime;

        this.gainNode.gain.setValueAtTime(startGain, startTime);
        this.gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        setTimeout(() => {
            if (callback) callback();
            // Restore gain after crossfade
            this.gainNode.gain.setValueAtTime(startGain, this.audioContext.currentTime);
        }, duration * 1000);
    }

    /**
     * Get audio context for advanced usage
     * @returns {AudioContext} Audio context instance
     */
    getAudioContext() {
        return this.audioContext;
    }

    /**
     * Check if a track is currently loaded
     * @returns {boolean}
     */
    hasTrack() {
        return !!this.currentTrack;
    }

    /**
     * Clean up resources
     */
    destroy() {
        if (this.audioElement) {
            this.audioElement.pause();
            this.audioElement.src = '';
        }
        if (this.audioContext) {
            this.audioContext.close();
        }
    }
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AudioEngine;
}