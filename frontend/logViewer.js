export class LogViewer {
    constructor(containerId, bufferSize = 10) {
        this.container = document.getElementById(containerId);
        this.bufferSize = bufferSize;
        this.buffer = []; // Stores HTML strings
        this.verbose = false;
        this.isPolling = false;
        this.lastUpdate = Date.now();
    }

    setVerbose(isVerbose) {
        this.verbose = isVerbose;
        this.refresh();
    }

    addLog(message, type = 'info') {
        const time = new Date().toLocaleTimeString().split(' ')[0];
        const html = `<div class="log-entry ${type}">[${time}] ${message}</div>`;

        // Always append, just limit by bufferSize
        this._append(html, this.bufferSize);
    }

    _append(html, maxLines) {
        this.container.insertAdjacentHTML('beforeend', html);
        // Trim from top if too many
        while (this.container.children.length > maxLines) {
            this.container.removeChild(this.container.firstElementChild);
        }
    }

    refresh() {
        // No-op in append mode
    }

    clear() {
        this.container.innerHTML = '';
    }
}
