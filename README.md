# 2x2 Rubik's Cube AI Solver

A web-based 2x2 Rubik's Cube solver comparing **BFS**, **Depth-Limited DFS**, and **A* Search** algorithms. 
Built using **Python (Flask)** for the AI backend and **Three.js** for the 3D frontend interface.

## Features

- **3D Visualization**: Interactive 3D cube with smooth animations and object rotation (drag to rotate, scroll to zoom).
- **AI Algorithms**:
  - **A* Search**: Uses a misplaced sticker heuristic (optimal).
  - **BFS (Breadth-First Search)**: Explores level by level (optimal, memory intensive).
  - **DFS (Depth-Limited)**: Fast but suboptimal, limited to depth 14.
- **Real-Time Logs**: Streaming search logs with "Visited/Expanded" counters and queue traversal.
- **Playback Controls**: Step-by-step solution replay with face highlighting.
- **Comparison Table**: Metrics for every solve (Time, Visited States, Solution Depth).
- **Themes**: Dark and Light mode support.

## Installation & Setup

1.  **Clone the repository** (or download files).
2.  **Navigate to the project folder**.

### Backend (Python/Flask)
Required: Python 3.10+

1.  Navigate to `backend/`:
    ```bash
    cd backend
    ```
2.  Install dependencies:
    ```bash
    pip install -r requirements.txt
    ```
3.  Run the Flask server:
    ```bash
    python app.py
    ```
    *Server runs on `http://127.0.0.1:5000`*

### Frontend (HTML/JS)
1.  Navigate to `frontend/`:
    ```bash
    cd frontend
    ```
2.  Start a local web server (Python recommended for simplicity):
    ```bash
    python -m http.server 8000
    ```
3.  Open `http://localhost:8000` in your browser.

## How to Use

1.  **Scramble**: Click the `Scramble` button (Shuffle icon) to randomize the cube.
2.  **Solve**: Click `Solve` (Bulb icon).
    - Select an algorithm from the modal (A*, BFS, DFS).
    - The Side Panel will slide open showing real-time search progress.
3.  **Playback**: Once solved, use the playback controls (Play, Next, Prev) to watch the solution.
4.  **Rotate**: Drag the cube to rotate the view. Click `Reset View` (Eye icon) to center it.
5.  **Themes**: Toggle Dark/Light mode with the moon icon in the top right.

## Technical Details

- **State Representation**: 24-integer array representing sticker colors.
- **Heuristic (A*)**: Misplaced stickers count / 4 (Admissible).
- **Throttling**: Search logs are emitted every 500 visited nodes to prevent UI freezing.
- **Terminology**: 
    - **Visited States**: Unique cube configurations processed.
    - **Queue Size**: States discovered but not yet processed (Frontier).

## Troubleshooting

- **Cube not loading?**: Ensure you are running the frontend via a local server (http://localhost:8000), NOT opening the file directly (file://).
- **Search fails?**: Ensure backend is running on port 5000. Check console for CORS errors.
