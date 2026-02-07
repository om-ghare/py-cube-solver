import time
import heapq
from collections import deque
import sys
import json

# Increase recursion limit just in case, though 2x2 is shallow
sys.setrecursionlimit(2000)

class Solver:
    def __init__(self):
        pass

    def solve_bfs_stream(self, start_cube):
        start_time = time.time()
        queue = deque([(start_cube, [])]) # (cube, path)
        visited = set()
        visited.add(start_cube)
        nodes_expanded = 0
        frontier_size = 1
        
        # Initial stats
        yield self._make_event("log", {
            "algo": "BFS",
            "status": "Searching",
            "visited": nodes_expanded,
            "depth": 0,
            "frontier": frontier_size,
            "message": "Starting BFS search..."
        })

        while queue:
            current_cube, path = queue.popleft()
            nodes_expanded += 1
            frontier_size = len(queue)

            # Artificial delay for visual effect
            time.sleep(0.0001)

            # Emit log every 500 nodes (throttled)
            if nodes_expanded % 500 == 0:
                elapsed = time.time() - start_time
                yield self._make_event("log", {
                    "algo": "BFS",
                    "status": "Searching",
                    "visited": nodes_expanded,
                    "depth": len(path),
                    "frontier": frontier_size,
                    "elapsed": f"{elapsed:.2f}s",
                    "message": f"Visited {nodes_expanded} States. Queue States: {frontier_size}"
                })

            if current_cube.is_solved():
                elapsed = time.time() - start_time
                yield self._make_event("solution", {
                     "algorithm": "Breadth-First Search (BFS)",
                     "solution": path,
                     "visited": nodes_expanded,
                     "time_taken": elapsed,
                     "elapsed": f"{elapsed:.2f}s",
                     "depth": len(path),
                     "frontier": frontier_size,
                     "status": "SOLVED",
                     "message": "Solution Found!"
                })
                return

            for move_name, next_cube in current_cube.get_successors():
                if next_cube not in visited:
                    visited.add(next_cube)
                    queue.append((next_cube, path + [move_name]))
        
        yield self._make_event("error", {"message": "No solution found."})

    def solve_dfs_stream(self, start_cube, max_depth=14):
        start_time = time.time()
        nodes_expanded = 0
        stack = [(start_cube, [])]
        frontier_size = 1
        
        yield self._make_event("log", {
            "algo": "DFS",
            "status": "Searching",
            "visited": 0,
            "depth": 0,
            "frontier": 1,
            "message": f"Starting DFS (Limit {max_depth})..."
        })
        
        while stack:
            current_cube, path = stack.pop()
            
            if len(path) > max_depth:
                continue
            
            nodes_expanded += 1
            frontier_size = len(stack)

            # Artificial delay
            time.sleep(0.0001)

            if nodes_expanded % 500 == 0:
                 elapsed = time.time() - start_time
                 yield self._make_event("log", {
                    "algo": "DFS",
                    "status": "Searching",
                    "visited": nodes_expanded,
                    "depth": len(path),
                    "frontier": frontier_size,
                    "elapsed": f"{elapsed:.2f}s",
                    "message": f"Backtracking... Visited: {nodes_expanded}, Depth: {len(path)}, Queue States: {frontier_size}"
                })

            if current_cube.is_solved():
                elapsed = time.time() - start_time
                yield self._make_event("solution", {
                     "algorithm": "Depth-First Search (DFS — Depth-Limited)",
                     "solution": path,
                     "visited": nodes_expanded,
                     "time_taken": elapsed,
                     "elapsed": f"{elapsed:.2f}s",
                     "depth": len(path),
                     "frontier": frontier_size,
                     "status": "SOLVED",
                     "message": "Solution Found!"
                })
                return
            
            successors = current_cube.get_successors()
            for move_name, next_cube in reversed(successors):
                if path and self._is_inverse(path[-1], move_name):
                    continue
                stack.append((next_cube, path + [move_name]))

        yield self._make_event("error", {"message": "No solution found within depth limit."})

    def solve_astar_stream(self, start_cube):
        start_time = time.time()
        count = 0
        pq = []
        
        g_score = 0
        h_score = start_cube.get_heuristic()
        f_score = g_score + h_score
        
        heapq.heappush(pq, (f_score, count, start_cube, [], g_score, h_score))
        visited = {} 
        visited[start_cube] = 0
        nodes_expanded = 0
        frontier_size = 1

        yield self._make_event("log", {
            "algo": "A*",
            "status": "Searching",
            "visited": 0,
            "depth": 0,
            "frontier": 1,
            "astar_data": f"f={f_score:.2f} (g={g_score}, h={h_score:.2f})",
            "message": "Starting A* Search..."
        })

        while pq:
            f, _, current_cube, path, g, h = heapq.heappop(pq)
            nodes_expanded += 1
            frontier_size = len(pq)

            # Artificial delay
            time.sleep(0.0001)

            if nodes_expanded % 500 == 0:
                elapsed = time.time() - start_time
                str_f = f"{f:.2f}"
                
                yield self._make_event("log", {
                    "algo": "A*",
                    "status": "Searching",
                    "visited": nodes_expanded,
                    "depth": g,
                    "frontier": frontier_size,
                    "elapsed": f"{elapsed:.2f}s",
                    "f": f,
                    "g": g,
                    "h": h,
                    "message": f"Visited {nodes_expanded}. Queue States: {frontier_size}"
                })

            if current_cube.is_solved():
                elapsed = time.time() - start_time
                yield self._make_event("solution", {
                     "algorithm": "A* Search",
                     "solution": path,
                     "visited": nodes_expanded,
                     "time_taken": elapsed,
                     "elapsed": f"{elapsed:.2f}s",
                     "depth": len(path),
                     "frontier": frontier_size,
                     "f": f,
                     "status": "SOLVED",
                     "message": "Solution Found!"
                })
                return

            current_g = len(path)
            
            if current_cube in visited and visited[current_cube] < current_g:
                continue

            for move_name, next_cube in current_cube.get_successors():
                new_g = current_g + 1
                if next_cube not in visited or new_g < visited[next_cube]:
                    visited[next_cube] = new_g
                    new_h = next_cube.get_heuristic()
                    new_f = new_g + new_h
                    count += 1
                    heapq.heappush(pq, (new_f, count, next_cube, path + [move_name], new_g, new_h))
        
        yield self._make_event("error", {"message": "No solution found"})

    def _make_event(self, event_type, data):
        return json.dumps({"type": event_type, "data": data})

    def _is_inverse(self, move1, move2):
        return (move1 == "U" and move2 == "U'") or \
               (move1 == "U'" and move2 == "U") or \
               (move1 == "R" and move2 == "R'") or \
               (move1 == "R'" and move2 == "R") or \
               (move1 == "F" and move2 == "F'") or \
               (move1 == "F'" and move2 == "F")
