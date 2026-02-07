from flask import Flask, jsonify, request, Response, stream_with_context
from flask_cors import CORS
from cube import Cube2x2
from solver import Solver
import random
import json

app = Flask(__name__)
CORS(app)

solver_engine = Solver()

@app.route('/scramble', methods=['GET'])
def scramble():
    length = 8
    moves = ["U", "U'", "R", "R'", "F", "F'"]
    scramble_moves = []
    cube = Cube2x2()
    
    last_move = ""
    for _ in range(length):
        move = random.choice(moves)
        while (move == "U'" and last_move == "U") or \
              (move == "U" and last_move == "U'") or \
              (move == "R'" and last_move == "R") or \
              (move == "R" and last_move == "R'") or \
              (move == "F'" and last_move == "F") or \
              (move == "F" and last_move == "F'"):
            move = random.choice(moves)
        
        cube.move(move)
        scramble_moves.append(move)
        last_move = move
        
    return jsonify({
        "scramble": scramble_moves,
        "state": cube.state
    })

@app.route('/solve', methods=['GET'])
def solve():
    # Using GET for EventSource/SSE compatibility simpler than POST stream in some browsers,
    # but we need to pass state. 
    # Pass state as JSON string in query param OR 
    # use POST and fetch()'s ReadableStream (best for modern browsers).
    # Since specific instructions said "Log UI... Live", fetch with streaming is good.
    # However, user mentioned "Real-time search log", SSE is classic.
    # Let's stick to standard Flask streaming response which works with fetch().
    
    # Check if we got data from args or body? 
    # Flask request can be tricky if we want to stream from a POST.
    # Actually, standard GET is best for EventSource.
    # Let's encode state as comma-separated string in URL.
    
    state_str = request.args.get('state')
    algorithm = request.args.get('algorithm', 'BFS')
    
    if not state_str:
        return jsonify({"error": "No state provided"}), 400
    
    try:
        # State expected as "0,0,0,1..."
        state = [int(x) for x in state_str.split(',')]
        cube = Cube2x2(state)
    except:
        return jsonify({"error": "Invalid state format"}), 400
        
    def generate():
        if algorithm == 'BFS':
            gen = solver_engine.solve_bfs_stream(cube)
        elif algorithm == 'DFS':
            gen = solver_engine.solve_dfs_stream(cube, max_depth=14)
        elif algorithm == 'A*':
            gen = solver_engine.solve_astar_stream(cube)
        else:
            yield f"data: {json.dumps({'type': 'error', 'data': {'message': 'Unknown algorithm'}})}\n\n"
            return

        for event_json in gen:
            # SSE Format: "data: ...\n\n"
            yield f"data: {event_json}\n\n"
            
    return Response(stream_with_context(generate()), mimetype='text/event-stream')

if __name__ == '__main__':
    app.run(debug=True, port=5000, threaded=True)
