import { CubeVisualizer } from './cube3d.js';
import { LogViewer } from './logViewer.js';
import { scrambleCube } from './api.js';

let visualizer;
let logger;
let currentScrambleState = null;
let currentSolution = null;

// Playback
let isPlaying = false;
let playbackIndex = 0;
let playbackInterval = null;

document.addEventListener('DOMContentLoaded', () => {
    visualizer = new CubeVisualizer('cube-container');
    logger = new LogViewer('logConsole', 2000); // Increased history

    // Theme
    if (localStorage.getItem('theme') === 'dark') {
        document.body.setAttribute('data-theme', 'dark');
    }

    setupEventListeners();
    setupIdleDetection();
});

function setupEventListeners() {
    // Event Listeners (Removed Verbose Toggle)
    document.getElementById('scrambleBtn').addEventListener('click', handleScramble);
    document.getElementById('resetBtn').addEventListener('click', handleReset);
    document.getElementById('themeToggleBtn').addEventListener('click', toggleTheme);
    // document.getElementById('resetViewBtn').remove(); // Removed from DOM

    // Modal Solving
    document.getElementById('solveModalBtn').addEventListener('click', () => {
        if (!currentScrambleState) {
            alert("Scramble the cube first!");
            return;
        }
        document.getElementById('algoModal').showModal();
    });

    document.getElementById('algoForm').addEventListener('submit', (e) => {
        handleSolve(document.getElementById('algoForm').method);
    });

    // Info Panel
    const panel = document.getElementById('logPanel');
    const stage = document.getElementById('cubeStage');

    document.getElementById('infoBtn').addEventListener('click', () => {
        panel.classList.remove('hidden');
        stage.style.transform = 'translateX(-180px)'; // Shift left to keep visual center

        // UI Shifts
        document.querySelector('.controls-bar').classList.add('panel-active');
        document.querySelector('.comparison-area').classList.add('panel-active');
    });

    document.getElementById('closePanelBtn').addEventListener('click', () => {
        panel.classList.add('hidden');
        stage.style.transform = 'translateX(0)';

        // UI Reset
        document.querySelector('.controls-bar').classList.remove('panel-active');
        document.querySelector('.comparison-area').classList.remove('panel-active');
    });

    // Playback
    document.getElementById('playPauseBtn').addEventListener('click', togglePlay);
    document.getElementById('nextBtn').addEventListener('click', () => stepPlayback(1));
    document.getElementById('prevBtn').addEventListener('click', () => stepPlayback(-1));
}

async function handleScramble() {
    try {
        const data = await scrambleCube();
        currentScrambleState = data.state;
        visualizer.reset();

        // Fast animate
        for (const move of data.scramble) {
            await visualizer.animateMove(move, 150);
        }
        logger.addLog("Scrambled: " + data.scramble.join(' '), 'system');
    } catch (e) {
        console.error(e);
    }
}

function handleReset() {
    visualizer.reset();
    currentScrambleState = null;
    currentSolution = null;
    logger.clear();
    document.getElementById('playbackControls').classList.add('hidden');
    document.getElementById('resultsTable').style.display = 'none';
    document.getElementById('astarFormula').classList.add('hidden');
}

function toggleTheme() {
    const isDark = document.body.getAttribute('data-theme') === 'dark';
    if (isDark) {
        document.body.removeAttribute('data-theme');
        localStorage.setItem('theme', 'light');
    } else {
        document.body.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
    }
}


async function handleSolve() {
    const form = document.getElementById('algoForm');
    const algo = form.algorithm.value;

    // UI Updates
    document.getElementById('logStatus').textContent = 'Searching...';
    document.getElementById('logStatus').className = 'value';
    logger.clear();
    document.getElementById('playbackControls').classList.add('hidden'); // Ensure hidden

    // Show A* Formula if applicable
    if (algo === 'A*') document.getElementById('astarFormula').classList.remove('hidden');
    else document.getElementById('astarFormula').classList.add('hidden');

    // Open panel
    document.getElementById('infoBtn').click();

    // Backend Stream
    const stateStr = currentScrambleState.join(',');
    const url = `http://127.0.0.1:5000/solve?algorithm=${algo}&state=${stateStr}`;
    const eventSource = new EventSource(url);

    eventSource.onmessage = (event) => {
        const payload = JSON.parse(event.data);
        const { type, data } = payload;

        if (type === 'log') {
            updateStats(data);
            if (data.message) logger.addLog(data.message);
        } else if (type === 'solution') {
            document.getElementById('logStatus').textContent = 'SOLVED';
            document.getElementById('logStatus').style.color = 'var(--success-color)';
            logger.addLog(`Solution Found: ${data.solution.length} moves`, 'system');

            updateStats(data); // Final stats
            currentSolution = data.solution;

            // Auto-Solve Animation then Table
            runAutoSolve(data).then(() => {
                addResultToTable(data);
            });

            eventSource.close();
        } else if (type === 'error') {
            logger.addLog(data.message, 'error');
            eventSource.close();
        }
    };

    eventSource.onerror = () => {
        if (eventSource.readyState !== EventSource.CLOSED) {
            logger.addLog("Connection lost", 'error');
            eventSource.close();
        }
    };
}

function updateStats(data) {
    if (!data) return;
    document.getElementById('logStatus').textContent = data.status || 'Idle';
    document.getElementById('statTime').textContent = data.elapsed || '0.00s';
    document.getElementById('statVisited').textContent = data.visited || '0';
    document.getElementById('statQueue').textContent = data.frontier || '0';
    document.getElementById('statDepth').textContent = data.depth || '0';

    if (data.algo === 'A*' && data.f !== undefined) {
        // Existing Formula update
        document.getElementById('astarFormula').classList.remove('hidden');
        document.getElementById('valF').textContent = data.f.toFixed(2);
        document.getElementById('valG').textContent = data.g;
        document.getElementById('valH').textContent = data.h.toFixed(2);
    } else {
        document.getElementById('astarFormula').classList.add('hidden');
    }
    // Fallback for initial/legacy data string
    if (data.astar_data) { // This was originally an 'else if' but the new structure makes it a separate check
        const gMatch = data.astar_data.match(/g=(\d+)/);
        const hMatch = data.astar_data.match(/h=([\d\.]+)/);
        if (gMatch && document.getElementById('valG')) document.getElementById('valG').textContent = gMatch[1];
        if (hMatch && document.getElementById('valH')) document.getElementById('valH').textContent = hMatch[1];
    }

    // Frontier Snapshot
    if (data.top_frontier && document.getElementById('frontierData')) {
        // data.top_frontier is Array of strings ["f=11.00", ...] or object
        // Backend sends list of strings.
        if (Array.isArray(data.top_frontier) && data.top_frontier.length > 0) {
            document.getElementById('frontierData').innerHTML = data.top_frontier.map(s => `<span class="badge">${s}</span>`).join(' ');
        } else {
            document.getElementById('frontierData').textContent = '-';
        }
    }
}

async function runAutoSolve(data) {
    // delay before starting
    await new Promise(r => setTimeout(r, 500));

    for (const move of data.solution) {
        visualizer.highlightFace(move[0], true);
        await visualizer.animateMove(move, 400); // 400ms speed
        visualizer.highlightFace(move[0], false);
    }
}

function addResultToTable(data) {
    const tbody = document.querySelector('#resultsTable tbody');
    const row = document.createElement('tr');
    row.innerHTML = `
        <td>${data.algorithm}</td>
        <td>${data.time_taken.toFixed(3)}</td>
        <td>${data.visited}</td>
        <td>${data.depth}</td>
    `;

    document.getElementById('resultsTable').style.display = 'table'; // Make visible

    // Stack on top (Newest First)
    if (tbody.firstChild) {
        tbody.insertBefore(row, tbody.firstChild);
    } else {
        tbody.appendChild(row);
    }
}


// --- Playback Logic ---

function togglePlay() {
    isPlaying = !isPlaying;
    const btn = document.getElementById('playPauseBtn');
    // Using correct Ionicons
    btn.innerHTML = isPlaying
        ? '<ion-icon name="pause-outline"></ion-icon>'
        : '<ion-icon name="play-outline"></ion-icon>';

    if (isPlaying) runPlayback();
    else clearTimeout(playbackInterval);
}

async function runPlayback() {
    if (!isPlaying) return;
    if (playbackIndex >= currentSolution.length) {
        isPlaying = false;
        togglePlay();
        // Make sure icon is play
        document.getElementById('playPauseBtn').innerHTML = '<ion-icon name="play-outline"></ion-icon>';
        return;
    }

    const move = currentSolution[playbackIndex];

    // Highlight Face
    const face = move[0];
    visualizer.highlightFace(face, true);

    const speed = document.getElementById('speedRange').value;
    await visualizer.animateMove(move, speed);

    visualizer.highlightFace(face, false);

    playbackIndex++;
    updatePlaybackUI();

    if (isPlaying) {
        runPlayback(); // Loop
    }
}

async function stepPlayback(dir) {
    if (isPlaying) {
        isPlaying = false;
        document.getElementById('playPauseBtn').innerHTML = '<ion-icon name="play-outline"></ion-icon>';
        clearTimeout(playbackInterval);
    }

    if (dir === 1 && playbackIndex < currentSolution.length) {
        const move = currentSolution[playbackIndex];
        visualizer.highlightFace(move[0], true);
        await visualizer.animateMove(move, 300);
        visualizer.highlightFace(move[0], false);
        playbackIndex++;
    } else if (dir === -1 && playbackIndex > 0) {
        playbackIndex--;
        let move = currentSolution[playbackIndex];
        if (move.endsWith("'")) move = move.slice(0, -1);
        else move += "'";

        visualizer.highlightFace(move[0], true);
        await visualizer.animateMove(move, 300);
        visualizer.highlightFace(move[0], false);
    }
    updatePlaybackUI();
}

function updatePlaybackUI() {
    if (!currentSolution) return;
    document.getElementById('moveCounter').textContent = `${playbackIndex} / ${currentSolution.length}`;
}

// --- Idle Overlay ---
function setupIdleDetection() {
    let idleTimer;
    const overlay = document.getElementById('idleOverlay');

    const resetTimer = () => {
        overlay.classList.add('hidden');
        clearTimeout(idleTimer);
        idleTimer = setTimeout(() => {
            overlay.classList.remove('hidden');
        }, 300000); // 5 mins
    };

    window.addEventListener('mousemove', resetTimer);
    window.addEventListener('keydown', resetTimer);
    window.addEventListener('click', resetTimer);

    resetTimer(); // Start
}
