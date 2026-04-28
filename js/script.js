"use strict";

class Stopwatch {
    constructor(id, precision = 'milliseconds') {
        this.id = id;
        this.startTime = null;
        this.interval = null;
        this.pausedTime = 0;
        this.laps = [];
        this.precision = precision;
        this.isRunning = false;
        this.isPaused = false;
    }

    setPrecision(precision) {
        this.precision = precision;
        this.updateDisplay();
    }

    start() {
        if (!this.interval) {
            this.startTime = new Date().getTime() - this.pausedTime;
            this.isRunning = true;
            this.isPaused = false;
            
            const intervalMs = this.getIntervalMs();
            this.interval = setInterval(this.updateTime.bind(this), intervalMs);
        }
    }

    getIntervalMs() {
        switch (this.precision) {
            case 'milliseconds':
                return 10;
            case 'centiseconds':
                return 100;
            case 'seconds':
            default:
                return 1000;
        }
    }

    stop() {
        clearInterval(this.interval);
        this.pausedTime = new Date().getTime() - this.startTime;
        this.interval = null;
        this.isRunning = false;
        this.isPaused = true;
    }

    resume() {
        if (this.isPaused) {
            this.start();
        }
    }

    lap() {
        if (!this.isRunning) return;
        
        let currentTime = new Date().getTime();
        let elapsedTime = currentTime - this.startTime;
        
        let lapTime = {
            total: elapsedTime,
            display: this.formatTime(elapsedTime),
            index: this.laps.length + 1
        };
        
        this.laps.push(lapTime);
        return lapTime;
    }

    reset() {
        this.stop();
        this.pausedTime = 0;
        this.isRunning = false;
        this.isPaused = false;
        this.laps = [];
        this.updateDisplay();
    }

    updateTime() {
        this.updateDisplay();
    }

    updateDisplay() {
        let currentTime = new Date().getTime();
        let elapsedTime = this.isRunning ? (currentTime - this.startTime) : this.pausedTime;
        let displayTime = this.formatTime(elapsedTime);
        
        const timeElement = document.getElementById(`time-${this.id}`);
        if (timeElement) {
            this.animateTimeChange(timeElement, displayTime);
        }
    }

    animateTimeChange(element, newTime) {
        const oldTime = element.textContent;
        if (oldTime !== newTime) {
            element.classList.add('time-change');
            element.textContent = newTime;
            setTimeout(() => {
                element.classList.remove('time-change');
            }, 100);
        }
    }

    formatTime(elapsedMs) {
        let hours = Math.floor(elapsedMs / 1000 / 60 / 60);
        let minutes = Math.floor(elapsedMs / 1000 / 60) % 60;
        let seconds = Math.floor(elapsedMs / 1000) % 60;
        let milliseconds = Math.floor(elapsedMs % 1000);
        let centiseconds = Math.floor(milliseconds / 10);

        let formattedTime = this.pad(hours) + ":" + this.pad(minutes) + ":" + this.pad(seconds);

        switch (this.precision) {
            case 'milliseconds':
                formattedTime += "." + this.padThree(milliseconds);
                break;
            case 'centiseconds':
                formattedTime += "." + this.pad(centiseconds);
                break;
            case 'seconds':
            default:
                break;
        }

        return formattedTime;
    }

    getLegend() {
        switch (this.precision) {
            case 'milliseconds':
                return "hh:mm:ss.mmm";
            case 'centiseconds':
                return "hh:mm:ss.cc";
            case 'seconds':
            default:
                return "hh:mm:ss";
        }
    }

    pad(number) {
        return (number < 10 ? "0" : "") + number;
    }

    padThree(number) {
        if (number < 10) return "00" + number;
        if (number < 100) return "0" + number;
        return number.toString();
    }

    getLapTimes() {
        return this.laps.map(lap => ({
            index: lap.index,
            time: lap.total,
            display: lap.display
        }));
    }
}

class StopwatchManager {
    constructor() {
        this.stopwatches = {};
        this.currentPrecision = 'milliseconds';
        this.stopwatchCount = 2;
        this.canvas = null;
        this.ctx = null;
        this.devicePixelRatio = window.devicePixelRatio || 1;
        this.lapDisplayThreshold = 5;
    }

    init() {
        this.canvas = document.getElementById('lap-chart');
        this.setupCanvas();
        
        this.setupEventListeners();
        this.createStopwatches();
        this.updateChartSelector();
        
        window.addEventListener('resize', () => {
            this.setupCanvas();
            const activeStopwatchId = document.getElementById('chart-stopwatch-select')?.value;
            if (activeStopwatchId) {
                this.updateChart(activeStopwatchId);
            }
        });
    }

    setupCanvas() {
        if (!this.canvas) return;
        
        const wrapper = this.canvas.parentElement;
        if (!wrapper) return;
        
        const containerWidth = wrapper.clientWidth || 600;
        const displayWidth = Math.min(containerWidth - 40, 800);
        const displayHeight = displayWidth * 0.5;
        
        this.canvas.style.width = displayWidth + 'px';
        this.canvas.style.height = displayHeight + 'px';
        
        this.canvas.width = displayWidth * this.devicePixelRatio;
        this.canvas.height = displayHeight * this.devicePixelRatio;
        
        this.ctx = this.canvas.getContext('2d');
        this.ctx.scale(this.devicePixelRatio, this.devicePixelRatio);
    }

    setupEventListeners() {
        const precisionSelect = document.getElementById('precision-select');
        const stopwatchCountSelect = document.getElementById('stopwatch-count');
        const fullscreenButton = document.getElementById('button-fullscreen');
        const chartStopwatchSelect = document.getElementById('chart-stopwatch-select');

        if (precisionSelect) {
            precisionSelect.addEventListener('change', (e) => {
                this.setGlobalPrecision(e.target.value);
            });
        }

        if (stopwatchCountSelect) {
            stopwatchCountSelect.addEventListener('change', (e) => {
                this.setStopwatchCount(parseInt(e.target.value));
            });
        }

        if (fullscreenButton) {
            fullscreenButton.addEventListener('click', () => {
                this.toggleFullscreen();
            });
        }

        if (chartStopwatchSelect) {
            chartStopwatchSelect.addEventListener('change', (e) => {
                this.updateChart(e.target.value);
            });
        }

        document.addEventListener('fullscreenchange', () => {
            const fullscreenButton = document.getElementById('button-fullscreen');
            if (fullscreenButton) {
                fullscreenButton.innerHTML = document.fullscreenElement ? 
                    `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-fullscreen-exit" viewBox="0 0 16 16">
                        <path d="M5.5 0a.5.5 0 0 1 .5.5v4A1.5 1.5 0 0 1 4.5 6h-4a.5.5 0 0 1 0-1h4a.5.5 0 0 0 .5-.5v-4a.5.5 0 0 1 .5-.5zm5 0a.5.5 0 0 1 .5.5v4a.5.5 0 0 0 .5.5h4a.5.5 0 0 1 0 1h-4A1.5 1.5 0 0 1 10 4.5v-4a.5.5 0 0 1 .5-.5zM0 10.5a.5.5 0 0 1 .5-.5h4A1.5 1.5 0 0 1 6 11.5v4a.5.5 0 0 1-1 0v-4a.5.5 0 0 0-.5-.5h-4a.5.5 0 0 1-.5-.5zm10 1a1.5 1.5 0 0 1 1.5-1.5h4a.5.5 0 0 1 0 1h-4a.5.5 0 0 0-.5.5v4a.5.5 0 0 1-1 0v-4z"/>
                    </svg>
                    Exit Fullscreen` : 
                    `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-fullscreen" viewBox="0 0 16 16">
                        <path d="M1.5 1a.5.5 0 0 0-.5.5v4a.5.5 0 0 1-1 0v-4A1.5 1.5 0 0 1 1.5 0h4a.5.5 0 0 1 0 1h-4zM10 .5a.5.5 0 0 1 .5-.5h4A1.5 1.5 0 0 1 16 1.5v4a.5.5 0 0 1-1 0v-4a.5.5 0 0 0-.5-.5h-4a.5.5 0 0 1-.5-.5zM.5 10a.5.5 0 0 1 .5.5v4a.5.5 0 0 0 .5.5h4a.5.5 0 0 1 0 1h-4A1.5 1.5 0 0 1 0 14.5v-4a.5.5 0 0 1 .5-.5zm15 0a.5.5 0 0 1 .5.5v4a1.5 1.5 0 0 1-1.5 1.5h-4a.5.5 0 0 1 0-1h4a.5.5 0 0 0 .5-.5v-4a.5.5 0 0 1 .5-.5z"/>
                    </svg>
                    Fullscreen`;
            }
        });
    }

    createStopwatches() {
        const container = document.getElementById('stopwatches-container');
        if (!container) return;

        container.innerHTML = '';
        
        for (let i = 1; i <= this.stopwatchCount; i++) {
            const stopwatchId = `stopwatch-${i}`;
            const stopwatch = new Stopwatch(stopwatchId, this.currentPrecision);
            this.stopwatches[stopwatchId] = stopwatch;

            const stopwatchHTML = this.createStopwatchHTML(stopwatchId, i);
            container.innerHTML += stopwatchHTML;
        }

        this.bindStopwatchEvents();
    }

    createStopwatchHTML(id, index) {
        return `
            <div class="stopwatch-card" id="${id}">
                <h3>Stopwatch ${index}</h3>
                <div class="watch mx-auto">
                    <p class="time-display" id="time-${id}">00:00:00.000</p>
                    <p class="legend" id="legend-${id}">hh:mm:ss.mmm</p>
                </div>

                <div class="buttons mx-auto">
                    <button class="btn btn-success" id="button-start-${id}">Start</button>
                    <button class="btn btn-warning" id="button-stop-${id}" style="display: none;">Pause</button>
                    <button class="btn btn-info" id="button-lap-${id}">Lap</button>
                    <button class="btn btn-danger" id="button-reset-${id}">Reset</button>
                </div>

                <div class="laps" id="laps-div-${id}" style="visibility: hidden;">
                    <div class="laps-header d-flex justify-content-between align-items-center mb-2">
                        <span class="laps-count" id="laps-count-${id}">Laps: 0</span>
                        <button class="btn btn-sm btn-outline-secondary toggle-laps-btn" id="toggle-laps-${id}" style="display: none;">
                            <span class="toggle-text">Show All</span>
                            <span class="toggle-icon">▼</span>
                        </button>
                    </div>
                    <ul id="laps-${id}" class="laps-list"></ul>
                    <div class="hidden-laps-container" id="hidden-laps-${id}" style="display: none;">
                        <ul id="hidden-laps-list-${id}" class="laps-list"></ul>
                    </div>
                </div>
            </div>
        `;
    }

    bindStopwatchEvents() {
        Object.keys(this.stopwatches).forEach(id => {
            const stopwatch = this.stopwatches[id];
            
            const startBtn = document.getElementById(`button-start-${id}`);
            const stopBtn = document.getElementById(`button-stop-${id}`);
            const lapBtn = document.getElementById(`button-lap-${id}`);
            const resetBtn = document.getElementById(`button-reset-${id}`);
            const toggleBtn = document.getElementById(`toggle-laps-${id}`);

            if (startBtn && stopBtn && lapBtn && resetBtn) {
                startBtn.addEventListener('click', () => {
                    this.handleStart(id);
                });

                stopBtn.addEventListener('click', () => {
                    this.handleStop(id);
                });

                lapBtn.addEventListener('click', () => {
                    this.handleLap(id);
                });

                resetBtn.addEventListener('click', () => {
                    this.handleReset(id);
                });
            }

            if (toggleBtn) {
                toggleBtn.addEventListener('click', () => {
                    this.toggleLapsDisplay(id);
                });
            }
        });
    }

    handleStart(id) {
        const stopwatch = this.stopwatches[id];
        if (!stopwatch) return;

        if (stopwatch.isPaused) {
            stopwatch.resume();
        } else {
            stopwatch.start();
        }

        this.updateButtonStates(id, true);
    }

    handleStop(id) {
        const stopwatch = this.stopwatches[id];
        if (!stopwatch) return;

        stopwatch.stop();
        this.updateButtonStates(id, false);
    }

    handleLap(id) {
        const stopwatch = this.stopwatches[id];
        if (!stopwatch) return;

        const lap = stopwatch.lap();
        if (lap) {
            const lapDiv = document.getElementById(`laps-div-${id}`);
            const lapList = document.getElementById(`laps-${id}`);
            const hiddenLapsList = document.getElementById(`hidden-laps-list-${id}`);
            const lapsCount = document.getElementById(`laps-count-${id}`);
            const toggleBtn = document.getElementById(`toggle-laps-${id}`);
            
            if (lapDiv && lapList) {
                lapDiv.style.visibility = 'visible';
                
                if (lapsCount) {
                    lapsCount.textContent = `Laps: ${lap.index}`;
                }
                
                const lapItem = document.createElement("li");
                lapItem.textContent = `Lap ${lap.index}: ${lap.display}`;
                lapItem.classList.add('lap-item');
                
                const currentDisplayedCount = lapList.children.length;
                
                if (currentDisplayedCount >= this.lapDisplayThreshold && hiddenLapsList) {
                    const oldestDisplayedItem = lapList.lastElementChild;
                    if (oldestDisplayedItem) {
                        hiddenLapsList.insertBefore(oldestDisplayedItem.cloneNode(true), hiddenLapsList.firstChild);
                        lapList.removeChild(oldestDisplayedItem);
                    }
                }
                
                lapList.insertBefore(lapItem, lapList.firstChild);
                
                if (toggleBtn && lap.index > this.lapDisplayThreshold) {
                    toggleBtn.style.display = 'inline-flex';
                }
            }

            this.updateChartIfActive(id);
            this.showChartContainer();
        }
    }

    toggleLapsDisplay(id) {
        const hiddenContainer = document.getElementById(`hidden-laps-${id}`);
        const toggleBtn = document.getElementById(`toggle-laps-${id}`);
        const toggleText = toggleBtn?.querySelector('.toggle-text');
        const toggleIcon = toggleBtn?.querySelector('.toggle-icon');
        
        if (!hiddenContainer || !toggleBtn) return;
        
        const isExpanded = hiddenContainer.style.display !== 'none';
        
        if (isExpanded) {
            hiddenContainer.style.display = 'none';
            if (toggleText) toggleText.textContent = 'Show All';
            if (toggleIcon) toggleIcon.textContent = '▼';
        } else {
            hiddenContainer.style.display = 'block';
            if (toggleText) toggleText.textContent = 'Show Less';
            if (toggleIcon) toggleIcon.textContent = '▲';
        }
    }

    handleReset(id) {
        const stopwatch = this.stopwatches[id];
        if (!stopwatch) return;

        stopwatch.reset();
        
        const timeElement = document.getElementById(`time-${id}`);
        if (timeElement) {
            timeElement.textContent = stopwatch.formatTime(0);
        }

        const lapDiv = document.getElementById(`laps-div-${id}`);
        if (lapDiv) {
            lapDiv.style.visibility = 'hidden';
        }
        
        const lapList = document.getElementById(`laps-${id}`);
        if (lapList) {
            lapList.innerHTML = '';
        }

        const hiddenLapsList = document.getElementById(`hidden-laps-list-${id}`);
        if (hiddenLapsList) {
            hiddenLapsList.innerHTML = '';
        }

        const hiddenContainer = document.getElementById(`hidden-laps-${id}`);
        if (hiddenContainer) {
            hiddenContainer.style.display = 'none';
        }

        const lapsCount = document.getElementById(`laps-count-${id}`);
        if (lapsCount) {
            lapsCount.textContent = 'Laps: 0';
        }

        const toggleBtn = document.getElementById(`toggle-laps-${id}`);
        if (toggleBtn) {
            toggleBtn.style.display = 'none';
            const toggleText = toggleBtn.querySelector('.toggle-text');
            const toggleIcon = toggleBtn.querySelector('.toggle-icon');
            if (toggleText) toggleText.textContent = 'Show All';
            if (toggleIcon) toggleIcon.textContent = '▼';
        }

        this.updateButtonStates(id, false);
        this.updateChartIfActive(id);
    }

    updateButtonStates(id, isRunning) {
        const startBtn = document.getElementById(`button-start-${id}`);
        const stopBtn = document.getElementById(`button-stop-${id}`);
        
        if (startBtn && stopBtn) {
            if (isRunning) {
                startBtn.style.display = 'none';
                stopBtn.style.display = 'inline-block';
            } else {
                startBtn.style.display = 'inline-block';
                stopBtn.style.display = 'none';
                
                const stopwatch = this.stopwatches[id];
                if (stopwatch && stopwatch.isPaused) {
                    startBtn.textContent = 'Resume';
                } else {
                    startBtn.textContent = 'Start';
                }
            }
        }
    }

    setGlobalPrecision(precision) {
        this.currentPrecision = precision;
        
        Object.keys(this.stopwatches).forEach(id => {
            const stopwatch = this.stopwatches[id];
            stopwatch.setPrecision(precision);
            
            const legendElement = document.getElementById(`legend-${id}`);
            if (legendElement) {
                legendElement.textContent = stopwatch.getLegend();
            }
            
            const timeElement = document.getElementById(`time-${id}`);
            if (timeElement && !stopwatch.isRunning) {
                timeElement.textContent = stopwatch.formatTime(stopwatch.pausedTime);
            }
        });
    }

    setStopwatchCount(count) {
        if (count < 1 || count > 3) return;
        this.stopwatchCount = count;
        
        Object.keys(this.stopwatches).forEach(id => {
            const stopwatch = this.stopwatches[id];
            if (stopwatch) {
                stopwatch.stop();
            }
        });
        
        this.stopwatches = {};
        this.createStopwatches();
        this.updateChartSelector();
    }

    toggleFullscreen() {
        const container = document.getElementById('main-container');
        if (!container) return;

        if (!document.fullscreenElement) {
            container.requestFullscreen().catch(err => {
                console.error('Error attempting to enable fullscreen:', err);
            });
        } else {
            document.exitFullscreen();
        }
    }

    updateChartSelector() {
        const selector = document.getElementById('chart-stopwatch-select');
        if (!selector) return;

        selector.innerHTML = '';
        
        Object.keys(this.stopwatches).forEach((id, index) => {
            const option = document.createElement('option');
            option.value = id;
            option.textContent = `Stopwatch ${index + 1}`;
            selector.appendChild(option);
        });
    }

    showChartContainer() {
        const container = document.getElementById('chart-container');
        if (container) {
            container.style.display = 'block';
        }
    }

    updateChartIfActive(stopwatchId) {
        const selector = document.getElementById('chart-stopwatch-select');
        if (selector && selector.value === stopwatchId) {
            this.updateChart(stopwatchId);
        }
    }

    updateChart(stopwatchId) {
        if (!this.ctx || !this.canvas) return;

        const stopwatch = this.stopwatches[stopwatchId];
        if (!stopwatch) return;

        const laps = stopwatch.getLapTimes();
        
        const displayWidth = parseInt(this.canvas.style.width) || 600;
        const displayHeight = parseInt(this.canvas.style.height) || 300;
        
        this.ctx.clearRect(0, 0, displayWidth, displayHeight);
        
        this.ctx.imageSmoothingEnabled = true;
        this.ctx.imageSmoothingQuality = 'high';
        
        if (laps.length === 0) {
            this.ctx.fillStyle = '#6c757d';
            this.ctx.font = '16px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText('No lap data yet', displayWidth / 2, displayHeight / 2);
            return;
        }

        const padding = { top: 30, right: 20, bottom: 40, left: 60 };
        const chartWidth = displayWidth - padding.left - padding.right;
        const chartHeight = displayHeight - padding.top - padding.bottom;
        
        const maxTime = Math.max(...laps.map(lap => lap.time));
        const minTime = Math.min(...laps.map(lap => lap.time));
        const timeRange = maxTime === minTime ? 1000 : maxTime - minTime;
        
        this.ctx.strokeStyle = '#e9ecef';
        this.ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = padding.top + (chartHeight * i / 4);
            this.ctx.beginPath();
            this.ctx.moveTo(padding.left, y);
            this.ctx.lineTo(displayWidth - padding.right, y);
            this.ctx.stroke();
            
            const timeValue = maxTime - (timeRange * i / 4);
            this.ctx.fillStyle = '#495057';
            this.ctx.font = '11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';
            this.ctx.textAlign = 'right';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(this.formatShortTime(timeValue), padding.left - 10, y);
        }
        
        if (laps.length > 0) {
            this.ctx.beginPath();
            this.ctx.moveTo(
                padding.left,
                padding.top + chartHeight - ((laps[0].time - minTime) / timeRange) * chartHeight
            );

            for (let i = 1; i < laps.length; i++) {
                const x = padding.left + (chartWidth * i / Math.max(laps.length - 1, 1));
                const y = padding.top + chartHeight - ((laps[i].time - minTime) / timeRange) * chartHeight;
                this.ctx.lineTo(x, y);
            }

            this.ctx.strokeStyle = '#25cff2';
            this.ctx.lineWidth = 2.5;
            this.ctx.lineCap = 'round';
            this.ctx.lineJoin = 'round';
            this.ctx.stroke();

            laps.forEach((lap, i) => {
                const x = padding.left + (chartWidth * i / Math.max(laps.length - 1, 1));
                const y = padding.top + chartHeight - ((lap.time - minTime) / timeRange) * chartHeight;
                
                this.ctx.beginPath();
                this.ctx.arc(x, y, 5, 0, Math.PI * 2);
                this.ctx.fillStyle = '#25cff2';
                this.ctx.fill();
                
                this.ctx.beginPath();
                this.ctx.arc(x, y, 2, 0, Math.PI * 2);
                this.ctx.fillStyle = '#fff';
                this.ctx.fill();
                
                this.ctx.fillStyle = '#495057';
                this.ctx.font = '11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';
                this.ctx.textAlign = 'center';
                this.ctx.textBaseline = 'top';
                this.ctx.fillText(`L${lap.index}`, x, displayHeight - padding.bottom + 8);
            });
        }
        
        this.ctx.strokeStyle = '#dee2e6';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.moveTo(padding.left, padding.top);
        this.ctx.lineTo(padding.left, displayHeight - padding.bottom);
        this.ctx.stroke();
    }

    formatShortTime(ms) {
        if (ms < 1000) {
            return `${ms}ms`;
        } else if (ms < 60000) {
            return `${(ms / 1000).toFixed(1)}s`;
        } else {
            const minutes = Math.floor(ms / 60000);
            const seconds = Math.floor((ms % 60000) / 1000);
            return `${minutes}m${seconds}s`;
        }
    }
}

const stopwatchManager = new StopwatchManager();

document.addEventListener('DOMContentLoaded', () => {
    try {
        stopwatchManager.init();
    } catch (error) {
        console.error('Error:', error);
    }
});