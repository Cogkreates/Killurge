// actions.js
import { appState, updateUserData, saveState, auth, db } from './state.js';
import { API_BASE, levelPrograms } from './config.js';

// ===== AUTH =====
export function showAuthModal(actionName, onSuccess) {
    const modal = document.createElement('div');
    modal.id = 'auth-modal';
    modal.className = 'fixed inset-0 z-[60] flex items-end justify-center';
    modal.innerHTML = `
    <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" onclick="window.actions.closeAuthModal()"></div>
    <div class="relative bg-white dark:bg-slate-800 rounded-t-3xl p-6 w-full max-w-md mx-auto modal-content">
      <div class="w-12 h-1.5 bg-slate-200 dark:bg-slate-600 rounded-full mx-auto mb-6"></div>
      <div class="text-center mb-6">
        <div class="w-16 h-16 rounded-2xl motion-gradient-killurge mx-auto flex items-center justify-center mb-4 shadow-xl float-icon">
          <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.879 16.121A3 3 0 1012.015 11L11 14H9c0 .768.293 1.536.879 2.121z"></path></svg>
        </div>
        <h3 class="text-xl font-bold text-slate-900 dark:text-white mb-2">Sign in to ${actionName}</h3>
        <p class="text-sm text-slate-500 dark:text-slate-400">Create your account to track progress, save data, and unlock all features.</p>
      </div>
      <form onsubmit="return window.actions.handleEmailAuth(event)" class="space-y-3 mb-6">
        <input id="auth-email" type="email" required placeholder="Email address" autocomplete="email" class="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl px-4 py-3.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-killurge-500" />
        <input id="auth-password" type="password" required minlength="6" placeholder="Password" autocomplete="current-password" class="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl px-4 py-3.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-killurge-500" />
        <p id="auth-error" class="text-xs text-rose-500 hidden"></p>
        <button type="submit" id="auth-submit-btn" class="w-full motion-gradient-killurge hover:opacity-90 text-white font-bold py-4 rounded-xl transition-opacity">Continue</button>
      </form>
      <button onclick="window.actions.toggleAuthMode()" id="auth-toggle-btn" class="w-full text-killurge-600 dark:text-killurge-400 font-semibold py-3 mt-1 text-sm">Don't have an account? Sign up</button>
      <button onclick="window.actions.closeAuthModal()" class="w-full text-slate-500 dark:text-slate-400 font-medium py-1 text-sm">Continue browsing as guest</button>
    </div>`;
    document.body.appendChild(modal);
}

export function closeAuthModal() { document.getElementById('auth-modal')?.remove(); }

let authModeIsSignUp = false;
export function toggleAuthMode() {
    authModeIsSignUp = !authModeIsSignUp;
    document.getElementById('auth-submit-btn').textContent = authModeIsSignUp ? 'Sign Up' : 'Continue';
    document.getElementById('auth-toggle-btn').textContent = authModeIsSignUp ? 'Already have an account? Sign in' : "Don't have an account? Sign up";
    const err = document.getElementById('auth-error');
    err.classList.add('hidden'); err.textContent = '';
}

export async function handleEmailAuth(event) {
    event.preventDefault();
    const email = document.getElementById('auth-email').value.trim();
    const password = document.getElementById('auth-password').value;
    const errEl = document.getElementById('auth-error');
    errEl.classList.add('hidden'); errEl.textContent = '';
    try {
        if (authModeIsSignUp) {
            const result = await auth.createUserWithEmailAndPassword(email, password);
            await result.user.sendEmailVerification();
            closeAuthModal();
            showToast('Account created! Please check your email to verify.');
        } else {
            const result = await auth.signInWithEmailAndPassword(email, password);
            if (!result.user.emailVerified) {
                showToast('Please verify your email before continuing.');
                await result.user.sendEmailVerification().catch(() => {});
                await auth.signOut();
                return false;
            }
            closeAuthModal();
            showToast('Welcome back!');
        }
    } catch (error) {
        errEl.textContent = error.message || 'Something went wrong.';
        errEl.classList.remove('hidden');
    }
    return false;
}

export function signOutUser() { auth.signOut(); }

export function requireAuth(actionName, callback) {
    if (!appState.isGuest) { callback(); return; }
    showAuthModal(actionName, callback);
}

// ===== TASKS =====
export async function toggleTask(taskId) {
    if (appState.isGuest) return;
    const task = appState.tasks.find(t => t.id === taskId);
    if (!task || task.completed) return;
    task.completed = true;
    await updateUserData({
        xp: (appState.userData.xp || 0) + task.xp,
        completedTasks: (appState.userData.completedTasks || 0) + 1,
        recoveryScore: Math.min((appState.userData.recoveryScore || 0) + 1, 100)
    });
    window.ui.renderHome(document.getElementById('main-content'));
}

// ===== CHECK-IN =====
export async function checkIn(mood) {
    if (appState.isGuest) return;
    const today = new Date().toISOString().split('T')[0];
    await db.collection('users').doc(appState.currentUser.uid).collection('checkins').doc(today).set({
        mood, date: today, createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    const lastCheckIn = appState.userData.lastCheckIn ? new Date(appState.userData.lastCheckIn) : null;
    const todayDate = new Date();
    let newStreak = appState.userData.checkInStreak || 0;
    if (lastCheckIn) {
        const diffDays = Math.floor((todayDate - lastCheckIn) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) newStreak += 1;
        else if (diffDays > 1) newStreak = 1;
    } else { newStreak = 1; }
    await updateUserData({
        lastCheckIn: todayDate.toISOString(),
        checkInStreak: newStreak,
        longestStreak: Math.max(newStreak, appState.userData.longestStreak || 0),
        cleanDays: (appState.userData.cleanDays || 0) + 1,
        recoveryScore: Math.min((appState.userData.recoveryScore || 0) + 2, 100)
    });
    appState.checkInData = { mood };
    window.ui.renderApp();
}

// ===== EXERCISES =====
export function markExerciseComplete(exerciseId, levelId, celebrate) {
    if (!appState.levelProgress.completedExercises.includes(exerciseId)) {
        appState.levelProgress.completedExercises.push(exerciseId);
    }
    const level = levelPrograms.find(l => l.id === levelId);
    const { progress } = window.state.getLevelStatus(level);
    if (progress === 100 && appState.levelProgress.unlockedLevel === levelId) {
        const nextLevel = levelPrograms.find(l => l.id === levelId + 1);
        if (nextLevel) {
            appState.levelProgress.unlockedLevel = nextLevel.id;
            saveState();
            window.ui.renderLevelDetail(document.getElementById('main-content'));
            showToast(`Level ${level.range} complete! Level ${nextLevel.range} unlocked.`);
            return;
        }
    }
    saveState();
    window.ui.renderLevelDetail(document.getElementById('main-content'));
    if (celebrate) showToast('Nice work — saved!');
}

export function saveReflection(exerciseId, levelId) {
    const text = document.getElementById(`refl-${exerciseId}`).value.trim();
    if (!text) { showToast('Write something first — even a sentence counts.'); return; }
    appState.exerciseData[exerciseId] = { ...(appState.exerciseData[exerciseId] || {}), text };
    saveState();
    markExerciseComplete(exerciseId, levelId, true);
}

export function toggleReminder(exerciseId) {
    const data = appState.exerciseData[exerciseId] || {};
    if (!data.reminder) {
        if (!('Notification' in window)) { showToast('Notifications not supported'); return; }
        Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
                appState.exerciseData[exerciseId] = { ...data, reminder: true };
                saveState();
                showToast("You'll be reminded about this today");
                setTimeout(() => {
                    if (appState.exerciseData[exerciseId]?.reminder) {
                        new Notification('Killurge reminder', { body: 'Come back and finish this exercise 💪' });
                    }
                }, 8 * 60 * 60 * 1000);
            } else { showToast('Notification permission denied'); }
            window.ui.renderLevelDetail(document.getElementById('main-content'));
        });
    } else {
        appState.exerciseData[exerciseId] = { ...data, reminder: false };
        saveState();
        window.ui.renderLevelDetail(document.getElementById('main-content'));
    }
}

export function addJournalEntry(exerciseId, levelId) {
    const noteInput = document.getElementById(`journal-note-${exerciseId}`);
    const note = noteInput ? noteInput.value.trim() : '';
    const data = appState.exerciseData[exerciseId] || { entries: [] };
    const entries = [...(data.entries || []), { note, date: new Date().toISOString() }];
    appState.exerciseData[exerciseId] = { ...data, entries };
    saveState();
    const level = levelPrograms.find(l => l.id === levelId);
    const ex = level.exercises.find(e => e.id === exerciseId);
    if (entries.length >= (ex.target || 3)) {
        markExerciseComplete(exerciseId, levelId, false);
        showToast('Journal goal reached — exercise complete!');
    } else {
        saveState();
        window.ui.renderLevelDetail(document.getElementById('main-content'));
    }
}

export function answerVideoQuestion(exerciseId, qIndex, oIndex, levelId) {
    const data = appState.exerciseData[exerciseId] || { answers: [] };
    const answers = [...(data.answers || [])];
    answers[qIndex] = oIndex;
    appState.exerciseData[exerciseId] = { ...data, answers };
    saveState();
    const level = levelPrograms.find(l => l.id === levelId);
    const ex = level.exercises.find(e => e.id === exerciseId);
    const allAnswered = ex.questions.every((q, i) => answers[i] !== undefined);
    if (allAnswered) markExerciseComplete(exerciseId, levelId, false);
    else window.ui.renderLevelDetail(document.getElementById('main-content'));
}

export function runExerciseAction(exerciseId, view, levelId) {
    markExerciseComplete(exerciseId, levelId, false);
    window.ui.switchView(view);
}

// ===== CHAT (SECURE VIA BACKEND PROXY) =====
export async function sendChatMessage() {
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if (!text) return;
    const container = document.getElementById('chat-messages');
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    container.innerHTML += `
    <div class="flex gap-3 justify-end message-bubble">
      <div class="bg-killurge-500 text-white rounded-2xl rounded-tr-sm px-4 py-3 shadow-sm max-w-[80%]">
        <p class="text-sm">${text}</p>
        <span class="text-xs text-killurge-100 mt-1 block">${time}</span>
      </div>
    </div>`;
    input.value = '';
    container.scrollTop = container.scrollHeight;
    container.innerHTML += `
    <div id="typing-indicator" class="flex gap-3">
      <div class="w-8 h-8 rounded-full motion-gradient-killurge flex items-center justify-center flex-shrink-0">
        <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path></svg>
      </div>
      <div class="bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
        <div class="flex gap-1">
          <div class="w-2 h-2 bg-slate-400 rounded-full typing-dot"></div>
          <div class="w-2 h-2 bg-slate-400 rounded-full typing-dot"></div>
          <div class="w-2 h-2 bg-slate-400 rounded-full typing-dot"></div>
        </div>
      </div>
    </div>`;
    container.scrollTop = container.scrollHeight;
    try {
        const response = await fetch(`${API_BASE}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: text })
        });
        const data = await response.json();
        document.getElementById('typing-indicator')?.remove();
        container.innerHTML += `
        <div class="flex gap-3 message-bubble">
          <div class="w-8 h-8 rounded-full motion-gradient-killurge flex items-center justify-center flex-shrink-0">
            <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path></svg>
          </div>
          <div class="bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm max-w-[80%]">
            <p class="text-sm text-slate-700 dark:text-slate-200">${data.reply}</p>
            <span class="text-xs text-slate-400 dark:text-slate-500 mt-1 block">${time}</span>
          </div>
        </div>`;
        container.scrollTop = container.scrollHeight;
    } catch (err) {
        document.getElementById('typing-indicator')?.remove();
        showToast('Network error. Please try again.');
    }
}

export function quickReply(text) {
    document.getElementById('chat-input').value = text;
    sendChatMessage();
}

// ===== COMMUNITY =====
export async function createPost() {
    if (appState.isGuest) return;
    const input = document.getElementById('post-input');
    const text = input.value.trim();
    if (!text || !appState.currentUser) return;
    await db.collection('posts').add({
        author: appState.userData.displayName || 'Anonymous',
        authorId: appState.currentUser.uid,
        avatar: (appState.userData.displayName || 'A')[0],
        avatarColor: 'motion-gradient-killurge',
        content: text, tag: 'General',
        tagColor: 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300',
        likes: 0, comments: 0, shares: 0,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    input.value = '';
    window.ui.renderCommunity(document.getElementById('main-content'));
}

// ===== MYSTERY =====
export function claimDailyMystery() {
    showToast('🎉 You claimed your daily mystery! +25 XP');
    updateUserData({ xp: (appState.userData.xp || 0) + 25 });
    window.ui.renderApp();
}

// ===== SOMATIC MODE (ZERO COGNITIVE LOAD) =====
export function activateSomaticMode() {
    const overlay = document.getElementById('somatic-overlay');
    overlay.classList.remove('hidden');
    if ('vibrate' in navigator) {
        window.somaticVibrateInterval = setInterval(() => {
            navigator.vibrate([4000, 4000]);
        }, 8000);
    }
    overlay.ondblclick = deactivateSomaticMode;
}

export function deactivateSomaticMode() {
    document.getElementById('somatic-overlay').classList.add('hidden');
    if (window.somaticVibrateInterval) {
        clearInterval(window.somaticVibrateInterval);
        navigator.vibrate(0);
    }
}

// ===== TOAST =====
export function showToast(msg) {
    const toast = document.createElement('div');
    toast.className = 'fixed top-20 left-1/2 -translate-x-1/2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-6 py-3 rounded-xl shadow-xl z-[200] flex items-center gap-2';
    toast.innerHTML = `<svg class="w-4 h-4 text-emerald-400 dark:text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg><span class="text-sm font-medium">${msg}</span>`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// ===== BOOKING =====
export function closeBookingModal() { document.getElementById('booking-modal')?.remove(); }

export function confirmBooking(name) {
    closeBookingModal();
    showToast(`Session with ${name} booked successfully!`);
}

// Expose to window for HTML onclick handlers
window.actions = {
    showAuthModal, closeAuthModal, toggleAuthMode, handleEmailAuth, signOutUser, requireAuth,
    toggleTask, checkIn, saveReflection, toggleReminder, addJournalEntry, answerVideoQuestion, runExerciseAction,
    sendChatMessage, quickReply, createPost, claimDailyMystery,
    activateSomaticMode, deactivateSomaticMode, showToast, closeBookingModal, confirmBooking
};
