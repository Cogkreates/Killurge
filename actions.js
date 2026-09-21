// actions.js
import { appState, updateUserData, saveState, auth, db } from './state.js';
import { renderApp, renderSomaticMode } from './ui.js';
import { API_BASE } from './config.js';

export async function sendChatMessage(message) {
    const container = document.getElementById('chat-messages');
    // ... (UI rendering for user message omitted for brevity, same as before) ...
    
    try {
        // SECURE: Calls our backend proxy, not Google directly
        const response = await fetch(`${API_BASE}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: message })
        });
        const data = await response.json();
        // ... (UI rendering for AI response using data.reply) ...
    } catch (err) {
        console.error("Chat error:", err);
    }
}

export function activateSomaticMode() {
    const overlay = document.getElementById('somatic-overlay');
    overlay.classList.remove('hidden');
    
    // HAPTIC FEEDBACK: 4 seconds vibrate, 4 seconds pause (Box Breathing rhythm)
    // This allows the user to close their eyes and put the phone in their pocket.
    if ('vibrate' in navigator) {
        window.somaticVibrateInterval = setInterval(() => {
            navigator.vibrate([4000, 4000]); 
        }, 8000);
    }

    // Exit on double tap
    overlay.ondblclick = deactivateSomaticMode;
}

export function deactivateSomaticMode() {
    const overlay = document.getElementById('somatic-overlay');
    overlay.classList.add('hidden');
    if (window.somaticVibrateInterval) {
        clearInterval(window.somaticVibrateInterval);
        navigator.vibrate(0); // Clear any pending vibrations
    }
}

export async function checkIn(mood) {
    if (appState.isGuest) return;
    const today = new Date().toISOString().split('T')[0];
    await db.collection('users').doc(appState.currentUser.uid).collection('checkins').doc(today).set({ mood, date: today });
    await updateUserData({ 
        streak: (appState.userData.streak || 0) + 1, 
        recoveryScore: Math.min((appState.userData.recoveryScore || 0) + 2, 100) 
    });
    renderApp();
}

// Expose to window for HTML onclick handlers
window.actions = { activateSomaticMode, deactivateSomaticMode, checkIn, sendChatMessage };
