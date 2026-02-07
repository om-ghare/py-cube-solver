import copy
import random

# Faces
# U: 0, 1, 2, 3
# L: 4, 5, 6, 7
# F: 8, 9, 10, 11
# R: 12, 13, 14, 15
# B: 16, 17, 18, 19
# D: 20, 21, 22, 23

# Initial Solved State (using colors 0-5)
# 0: White (U)
# 1: Orange (L)
# 2: Green (F)
# 3: Red (R)
# 4: Blue (B)
# 5: Yellow (D)

SOLVED_STATE = [
    0, 0, 0, 0,  # U
    1, 1, 1, 1,  # L
    2, 2, 2, 2,  # F
    3, 3, 3, 3,  # R
    4, 4, 4, 4,  # B
    5, 5, 5, 5   # D
]

class Cube2x2:
    def __init__(self, state=None):
        if state:
            self.state = list(state)
        else:
            self.state = list(SOLVED_STATE)

    def is_solved(self):
        return self.state == SOLVED_STATE

    def clone(self):
        return Cube2x2(list(self.state))

    def __hash__(self):
        return hash(tuple(self.state))

    def __eq__(self, other):
        return tuple(self.state) == tuple(other.state)
        
    def __lt__(self, other):
        # Needed for PriorityQueue comparison if f-scores are equal
        return tuple(self.state) < tuple(other.state)

    def move(self, move_name):
        # U, U', R, R', F, F'
        if move_name == 'U':
            self.rotate_U()
        elif move_name == "U'":
            self.rotate_U_prime()
        elif move_name == 'R':
            self.rotate_R()
        elif move_name == "R'":
            self.rotate_R_prime()
        elif move_name == 'F':
            self.rotate_F()
        elif move_name == "F'":
            self.rotate_F_prime()
        return self

    # --- Basic Rotations ---
    # Helper to rotate face stickers
    def _rotate_face_cw(self, start_idx):
        s = self.state
        # Indices: 0 1
        #          2 3
        # Rotate CW: 0->1, 1->3, 3->2, 2->0
        tmp = s[start_idx]
        s[start_idx] = s[start_idx + 2]
        s[start_idx + 2] = s[start_idx + 3]
        s[start_idx + 3] = s[start_idx + 1]
        s[start_idx + 1] = tmp

    def _rotate_face_ccw(self, start_idx):
        s = self.state
        # Rotate CCW: 0->2, 2->3, 3->1, 1->0
        tmp = s[start_idx]
        s[start_idx] = s[start_idx + 1]
        s[start_idx + 1] = s[start_idx + 3]
        s[start_idx + 3] = s[start_idx + 2]
        s[start_idx + 2] = tmp

    def rotate_U(self):
        self._rotate_face_cw(0)
        s = self.state
        # Ring: L(0,1) -> B(0,1) -> R(0,1) -> F(0,1) -> L(0,1)
        # Indices:
        # L top: 4, 5
        # B top: 16, 17
        # R top: 12, 13
        # F top: 8, 9
        
        # Save F
        tmp0, tmp1 = s[8], s[9]
        # R -> F
        s[8], s[9] = s[12], s[13]
        # B -> R
        s[12], s[13] = s[16], s[17]
        # L -> B
        s[16], s[17] = s[4], s[5]
        # Saved F -> L
        s[4], s[5] = tmp0, tmp1

    def rotate_U_prime(self):
        self._rotate_face_ccw(0)
        s = self.state
        # Inverse of U
        tmp0, tmp1 = s[8], s[9]
        s[8], s[9] = s[4], s[5]
        s[4], s[5] = s[16], s[17]
        s[16], s[17] = s[12], s[13]
        s[12], s[13] = tmp0, tmp1

    def rotate_R(self):
        self._rotate_face_cw(12)
        s = self.state
        
        # Save U values
        u1, u3 = s[1], s[3]
        f9, f11 = s[9], s[11]
        d21, d23 = s[21], s[23]
        b16, b18 = s[16], s[18]
        
        # Flow: F -> U -> B -> D -> F
        
        # U <- F
        s[1] = f9
        s[3] = f11
        
        # B <- U
        s[16] = u3
        s[18] = u1
        
        # D <- B
        s[21] = b18
        s[23] = b16
        
        # F <- D
        s[9] = d21
        s[11] = d23

    def rotate_R_prime(self):
        self._rotate_face_ccw(12)
        s = self.state
        
        # Save values
        u1, u3 = s[1], s[3]
        f9, f11 = s[9], s[11]
        d21, d23 = s[21], s[23]
        b16, b18 = s[16], s[18]
        
        # Inverse Flow: F <- U <- B <- D <- F
        
        # U <- B
        s[3] = b16
        s[1] = b18
        
        # F <- U
        s[9] = u1
        s[11] = u3
        
        # D <- F
        s[21] = f9
        s[23] = f11
        
        # B <- D
        s[18] = d21
        s[16] = d23

    def rotate_F(self):
        self._rotate_face_cw(8)
        s = self.state
        # Ring: U(2,3) -> R(0,2)[12,14] -> D(1,0)[21,20] -> L(3,1)[7,5] -> U(2,3)
        # U2 -> R12 -> D21 -> L7 -> U2
        # U3 -> R14 -> D20 -> L5 -> U3
        
        u2, u3 = s[2], s[3]
        
        # L -> U
        s[2] = s[7]
        s[3] = s[5]
        
        # D -> L
        s[7] = s[21]
        s[5] = s[20]
        
        # R -> D
        s[21] = s[12]
        s[20] = s[14]
        
        # U -> R
        s[12] = u2
        s[14] = u3

    def rotate_F_prime(self):
        self._rotate_face_ccw(8)
        s = self.state
        u2, u3 = s[2], s[3]
        
        # R -> U
        s[2] = s[12]
        s[3] = s[14]
        
        # D -> R
        s[12] = s[21]
        s[14] = s[20]
        
        # L -> D
        s[21] = s[7]
        s[20] = s[5]
        
        # U -> L
        s[7] = u2
        s[5] = u3

    def get_successors(self):
        moves = ["U", "U'", "R", "R'", "F", "F'"]
        succ = []
        for m in moves:
            new_cube = self.clone()
            new_cube.move(m)
            succ.append((m, new_cube))
        return succ
        
    def get_heuristic(self):
        # Number of misplaced stickers / 8 (admissible)
        diff = 0
        for i in range(24):
            if self.state[i] != SOLVED_STATE[i]:
                diff += 1
        return diff / 8.0 
