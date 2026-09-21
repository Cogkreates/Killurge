// ui.js
import { appState, toggleDarkMode } from './state.js';
import { renderApp } from './ui.js'; // Self-reference for re-renders

export function renderApp() {
    if (appState.darkMode) document.body.classList.add('dark');
    const root = document.getElementById('root');
    root.innerHTML = `
        <header class="sticky top-0 z-40 glass border-b border-slate-100 dark:border-slate-700 px-5 py-4">
            <div class="flex items-center justify-between">
                <h1 class="font-bold text-xl text-slate-900 dark:text-white">Killurge</h1>
                <button onclick="window.state.toggleDarkMode()" class="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                    ${appState.darkMode ? '☀️' : '🌙'}
                </button>
            </div>
            <div class="mt-3">
                <div class="flex justify-between text-xs mb-1">
                    <span class="text-slate-500 font-medium">Level ${appState.userData.level}</span>
                    <span class="text-killurge-600 font-bold">${appState.userData.xp} XP</span>
                </div>
                <div class="h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div class="h-full bg-killurge-500 rounded-full progress-fill" style="width: ${(appState.userData.xp % 500) / 5}%"></div>
                </div>
            </div>
        </header>
        <main class="px-5 pt-5" id="main-content"></main>
        ${renderNav()}
    `;
    renderHome();
}

function renderNav() {
    const views = ['home', 'levels', 'coach', 'profile'];
    return `
        <nav class="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 px-2 py-2 z-50 max-w-md mx-auto">
            <div class="flex items-center justify-around">
                ${views.map(v => `
                    <button onclick="window.ui.switchView('${v}')" class="flex flex-col items-center gap-1 py-1 px-3 rounded-xl ${appState.currentView === v ? 'text-killurge-600' : 'text-slate-400'}">
                        <span class="text-[10px] font-semibold capitalize">${v}</span>
                    </button>
                `).join('')}
            </div>
        </nav>
    `;
}

export function renderHome() {
    appState.currentView = 'home';
    document.getElementById('main-content').innerHTML = `
        <div class="space-y-5 pb-6">
            <div class="motion-gradient-killurge rounded-2xl p-5 text-white shadow-xl">
                <h2 class="text-xl font-bold mb-2">How are you feeling right now?</h2>
                <div class="grid grid-cols-4 gap-2">
                    ${['😊', '🙂', '😐', '😔'].map((emoji, i) => `
                        <button onclick="window.actions.checkIn(['great','good','okay','struggling'][${i}])" class="bg-white/20 hover:bg-white/30 rounded-xl py-3 text-2xl active:scale-95 transition-all">${emoji}</button>
                    `).join('')}
                </div>
            </div>
            <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5">
                <h3 class="font-bold text-slate-900 dark:text-white mb-3">Today's Focus</h3>
                <p class="text-sm text-slate-600 dark:text-slate-300">Remember: Urges are like waves. They peak and pass. You don't have to fight them, just surf them.</p>
           0</div>
        </div>
    `;
}

export function renderSomaticMode() {
    // Handled by actions.js toggling the overlay in index.html
}

window.ui = { renderApp, switchView: (v) => { appState.currentView = v; renderApp(); } };
window.state = { toggleDarkMode };
