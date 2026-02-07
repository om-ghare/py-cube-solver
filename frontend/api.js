const API_URL = 'http://127.0.0.1:5000';

export async function scrambleCube() {
    try {
        const response = await fetch(`${API_URL}/scramble`);
        if (!response.ok) throw new Error('Network response was not ok');
        return await response.json();
    } catch (error) {
        console.error('Error scrambling:', error);
        throw error;
    }
}

export async function solveCube(state, algorithm) {
    try {
        const response = await fetch(`${API_URL}/solve`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ state, algorithm }),
        });
        if (!response.ok) throw new Error('Network response was not ok');
        return await response.json();
    } catch (error) {
        console.error('Error solving:', error);
        throw error;
    }
}
