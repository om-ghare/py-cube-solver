import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const CUBE_SIZE = 1;
const SPACING = 0.05;
const COLORS = {
    U: 0xFFFFFF, D: 0xFFD700, // Balanced Yellow
    F: 0x00C853, B: 0x2962FF, // Balanced Green, Blue
    R: 0xD50000, L: 0xFF6D00  // Balanced Red, Orange
};

const FACE_MATERIALS = [
    new THREE.MeshStandardMaterial({ color: COLORS.R, roughness: 0.1 }),
    new THREE.MeshStandardMaterial({ color: COLORS.L, roughness: 0.1 }),
    new THREE.MeshStandardMaterial({ color: COLORS.U, roughness: 0.1 }),
    new THREE.MeshStandardMaterial({ color: COLORS.D, roughness: 0.1 }),
    new THREE.MeshStandardMaterial({ color: COLORS.F, roughness: 0.1 }),
    new THREE.MeshStandardMaterial({ color: COLORS.B, roughness: 0.1 }),
];

export class CubeVisualizer {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.width = this.container.clientWidth;
        this.height = this.container.clientHeight;

        this.scene = new THREE.Scene();
        this.scene.background = null; // Transparent for CSS background to show through? Or match theme.
        // Actually CSS sets bg color.

        this.defaultCamPos = new THREE.Vector3(5, 5, 7);
        this.camera = new THREE.PerspectiveCamera(45, this.width / this.height, 0.1, 100);
        this.camera.position.copy(this.defaultCamPos);
        this.camera.lookAt(0, 0, 0);

        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(this.width, this.height);
        this.container.appendChild(this.renderer.domElement);

        // Main group for Object Rotation
        this.mainGroup = new THREE.Group();
        this.scene.add(this.mainGroup);

        this._setupInteraction();
        this.cubies = [];
        this.isAnimating = false;

        this._setupLights();
        this._createCube();

        window.addEventListener('resize', () => this._onResize());
        this._animate();
    }

    _setupInteraction() {
        this.isDragging = false;
        this.previousMousePosition = { x: 0, y: 0 };
        const dom = this.renderer.domElement;

        const onStart = (x, y) => {
            this.isDragging = true;
            this.previousMousePosition = { x, y };
        };
        const onMove = (x, y) => {
            if (!this.isDragging) return;
            const deltaX = x - this.previousMousePosition.x;
            const deltaY = y - this.previousMousePosition.y;
            this._rotateGroup(deltaX, deltaY);
            this.previousMousePosition = { x, y };
        };
        const onEnd = () => {
            this.isDragging = false;
            // Reset rotation to default identity smoothly when drag ends
            this.resetView();
        };

        // Mouse
        dom.addEventListener('mousedown', (e) => onStart(e.offsetX, e.offsetY));
        dom.addEventListener('mousemove', (e) => onMove(e.offsetX, e.offsetY));
        window.addEventListener('mouseup', onEnd);

        // Touch
        dom.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const rect = dom.getBoundingClientRect();
            onStart(e.touches[0].clientX - rect.left, e.touches[0].clientY - rect.top);
        }, { passive: false });
        dom.addEventListener('touchmove', (e) => {
            e.preventDefault();
            const rect = dom.getBoundingClientRect();
            onMove(e.touches[0].clientX - rect.left, e.touches[0].clientY - rect.top);
        }, { passive: false });
        window.addEventListener('touchend', onEnd);
    }

    _rotateGroup(deltaX, deltaY) {
        const sensitivity = 0.01;
        this.mainGroup.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), deltaX * sensitivity);
        this.mainGroup.rotateOnWorldAxis(new THREE.Vector3(1, 0, 0), deltaY * sensitivity);
    }

    resetView() {
        // Reset rotation to Identity
        // Animate it?
        const startQ = this.mainGroup.quaternion.clone();
        const endQ = new THREE.Quaternion().identity();

        const duration = 500;
        const start = Date.now();

        const tick = () => {
            const p = Math.min((Date.now() - start) / duration, 1);
            const ease = 1 - Math.pow(1 - p, 3);
            this.mainGroup.quaternion.slerpQuaternions(startQ, endQ, ease);
            if (p < 1) requestAnimationFrame(tick);
        };
        tick();
    }

    _setupLights() {
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);
        this.dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
        this.dirLight.position.set(10, 20, 10);
        this.scene.add(this.dirLight);
    }

    _createCube() {
        const offset = (CUBE_SIZE + SPACING) / 2;
        for (let x = -1; x <= 1; x += 2) {
            for (let y = -1; y <= 1; y += 2) {
                for (let z = -1; z <= 1; z += 2) {
                    const geometry = new THREE.BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE);
                    const materials = FACE_MATERIALS.map(m => m.clone());
                    const cubie = new THREE.Mesh(geometry, materials);
                    cubie.position.set(x * offset, y * offset, z * offset);

                    // Edges
                    const edges = new THREE.EdgesGeometry(geometry);
                    cubie.add(new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x000000 })));

                    this.cubies.push(cubie);
                    this.mainGroup.add(cubie);
                }
            }
        }
    }

    highlightFace(faceName, active) {
        const cubies = this._selectCubies(faceName);
        // Map faceName to material index (Same as before)
        const map = { 'R': 0, 'L': 1, 'U': 2, 'D': 3, 'F': 4, 'B': 5 };
        const idx = map[faceName];
        if (idx === undefined) return;

        const color = active ? 0x666666 : 0x000000;
        cubies.forEach(c => {
            if (c.material[idx]) c.material[idx].emissive.setHex(color);
        });
    }

    _onResize() {
        this.width = this.container.clientWidth;
        this.height = this.container.clientHeight;
        this.camera.aspect = this.width / this.height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(this.width, this.height);
    }

    _animate() {
        requestAnimationFrame(() => this._animate());
        this.renderer.render(this.scene, this.camera);
    }

    reset() {
        // Clear children of mainGroup
        while (this.mainGroup.children.length > 0) {
            this.mainGroup.remove(this.mainGroup.children[0]);
        }
        this.cubies = [];
        this.mainGroup.rotation.set(0, 0, 0);
        this._createCube();
    }

    // SAFE ANIMATION PATTERN (Requested Update)
    async animateMove(moveName, duration = 500) {
        if (this.isAnimating && duration > 0) return;
        this.isAnimating = true;

        return new Promise(resolve => {
            const axisName = this._getAxis(moveName);
            let angle = -Math.PI / 2;
            if (moveName.startsWith('L') || moveName.startsWith('B')) angle = Math.PI / 2;
            if (moveName.includes("'")) angle *= -1;

            const cubiesToRotate = this._selectCubies(moveName);

            // Create pivot at center of mainGroup (0,0,0)
            const pivot = new THREE.Object3D();
            pivot.rotation.set(0, 0, 0);
            this.mainGroup.add(pivot);

            // ATTACH Pattern: Preserves world transform
            cubiesToRotate.forEach(cubie => {
                pivot.attach(cubie);
            });

            if (duration === 0) {
                // Instant
                if (axisName === 'x') pivot.rotation.x = angle;
                if (axisName === 'y') pivot.rotation.y = angle;
                if (axisName === 'z') pivot.rotation.z = angle;
                pivot.updateMatrixWorld(true);

                // Detach back to mainGroup
                while (pivot.children.length > 0) {
                    this.mainGroup.attach(pivot.children[0]);
                }
                this.mainGroup.remove(pivot);
                this._snapToGrid();
                this.isAnimating = false;
                resolve();
                return;
            }

            const startTime = Date.now();
            const animateStep = () => {
                const elapsed = Date.now() - startTime;
                const progress = Math.min(elapsed / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 3);
                const currentAngle = angle * eased;

                if (axisName === 'x') pivot.rotation.x = currentAngle;
                if (axisName === 'y') pivot.rotation.y = currentAngle;
                if (axisName === 'z') pivot.rotation.z = currentAngle;

                if (progress < 1) {
                    requestAnimationFrame(animateStep);
                } else {
                    // Finalize
                    if (axisName === 'x') pivot.rotation.x = angle;
                    if (axisName === 'y') pivot.rotation.y = angle;
                    if (axisName === 'z') pivot.rotation.z = angle;
                    pivot.updateMatrixWorld(true);

                    // Detach back
                    while (pivot.children.length > 0) {
                        this.mainGroup.attach(pivot.children[0]);
                    }
                    this.mainGroup.remove(pivot);
                    this._snapToGrid();
                    this.isAnimating = false;
                    resolve();
                }
            };
            animateStep();
        });
    }

    _getAxis(move) {
        if (move.startsWith('U') || move.startsWith('D')) return 'y';
        if (move.startsWith('L') || move.startsWith('R')) return 'x';
        if (move.startsWith('F') || move.startsWith('B')) return 'z';
        return 'y';
    }

    _selectCubies(move) {
        const epsilon = 0.1;
        return this.cubies.filter(c => {
            // Check position relative to MAIN GROUP (since they are children of it)
            // But mainGroup might be rotated?
            // "cubie.position" is local to parent (mainGroup).
            // Logic is sound as long as cubies are children of mainGroup.

            const p = c.position;
            if (move.startsWith('U')) return p.y > epsilon;
            if (move.startsWith('D')) return p.y < -epsilon;
            if (move.startsWith('R')) return p.x > epsilon;
            if (move.startsWith('L')) return p.x < -epsilon;
            if (move.startsWith('F')) return p.z > epsilon;
            if (move.startsWith('B')) return p.z < -epsilon;
            return false;
        });
    }

    _snapToGrid() {
        this.cubies.forEach(c => {
            c.position.x = Math.round(c.position.x * 2) / 2;
            c.position.y = Math.round(c.position.y * 2) / 2;
            c.position.z = Math.round(c.position.z * 2) / 2;
            c.rotation.x = Math.round(c.rotation.x / (Math.PI / 2)) * (Math.PI / 2);
            c.rotation.y = Math.round(c.rotation.y / (Math.PI / 2)) * (Math.PI / 2);
            c.rotation.z = Math.round(c.rotation.z / (Math.PI / 2)) * (Math.PI / 2);
            c.updateMatrix();
        });
    }
}
