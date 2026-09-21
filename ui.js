// ui.js
import { appState, applyDarkMode, toggleDarkMode, getLevelStatus } from './state.js';
import { levelPrograms, communityPreview } from './config.js';

// ===== AUTH STATE LISTENER =====
import { auth, db } from './state.js';
import { guestUserData } from './config.js';

auth.onAuthStateChanged(async (user) => {
    appState.currentUser = user;
    if (user) {
        appState.isGuest = false;
        const doc = await db.collection('users').doc(user.uid).get();
        if (doc.exists) {
            appState.userData = doc.data();
        } else {
            appState.userData = {
                displayName: user.displayName || 'Anonymous', email: user.email, photoURL: user.photoURL,
                level: 1, xp: 0, streak: 0, longestStreak: 0, cleanDays: 0, totalTasks: 0, completedTasks: 0,
                triggersAvoided: 0, lastCheckIn: null, checkInStreak: 0, recoveryScore: 0,
                joinedDate: firebase.firestore.FieldValue.serverTimestamp(),
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            await db.collection('users').doc(user.uid).set(appState.userData);
        }
        const today = new Date().toISOString().split('T')[0];
        const checkInDoc = await db.collection('users').doc(user.uid).collection('checkins').doc(today).get();
        appState.checkInData = checkInDoc.exists ? checkInDoc.data() : null;
    } else {
        appState.isGuest = true;
        appState.userData = { ...guestUserData };
        appState.checkInData = null;
    }
    renderApp();
});

// ===== MAIN RENDER =====
export function renderApp() {
    applyDarkMode();
    appState.dailyInsight = getDailyInsight();
    const xpPercent = Math.min((appState.userData.xp / (appState.userData.level * 500)) * 100, 100);
    document.getElementById('root').innerHTML = `
    <div class="max-w-md mx-auto min-h-screen bg-white dark:bg-slate-900 shadow-2xl relative pb-24">
      ${renderHeader(xpPercent)}
      <main class="px-5 pt-5" id="main-content"></main>
      ${renderNav()}
    </div>`;
    switchView(appState.currentView);
}

function renderHeader(xpPercent) {
    const guestBanner = appState.isGuest ? `
      <div class="mt-3 bg-killurge-50 dark:bg-slate-800 border border-killurge-100 dark:border-slate-700 rounded-lg px-3 py-2 flex items-center justify-between">
        <span class="text-xs text-killurge-700 dark:text-killurge-300 font-medium">Browsing as guest — sign in to save progress</span>
        <button onclick="window.actions.showAuthModal('save your progress', () => {})" class="text-xs bg-killurge-500 text-white px-3 py-1 rounded-lg font-semibold">Sign In</button>
      </div>` : '';
    return `
      <header class="sticky top-0 z-40 glass border-b border-slate-100 dark:border-slate-700 px-5 py-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl motion-gradient-killurge flex items-center justify-center shadow-lg float-icon">
              <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.879 16.121A3 3 0 1012.015 11L11 14H9c0 .768.293 1.536.879 2.121z"></path></svg>
            </div>
            <div>
              <h1 class="font-bold text-lg text-slate-900 dark:text-white leading-tight">Killurge</h1>
              <p class="text-xs text-slate-500 dark:text-slate-400 font-medium">Day ${appState.userData.streak || 0} of Recovery</p>
            </div>
          </div>
          <div class="flex items-center gap-3">
            <button onclick="window.state.toggleDarkMode()" class="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center transition-colors">
              <span class="text-sm">${appState.darkMode ? '☀️' : '🌙'}</span>
            </button>
            <div class="flex items-center gap-1.5 bg-amber-50 dark:bg-amber-900/20 px-3 py-1.5 rounded-full border border-amber-100 dark:border-amber-800">
              <svg class="w-4 h-4 text-amber-500 streak-flame" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.214.33-.403.713-.57 1.116-.334.804-.614 1.768-.84 2.734a31.365 31.365 0 00-.613 3.58 2.64 2.64 0 01-.945-1.067c-.328-.68-.398-1.534-.398-2.654A1 1 0 005.05 6.05 6.981 6.981 0 003 11a7 7 0 1011.95-4.95c-.592-.591-.98-.985-1.348-1.467-.363-.476-.724-1.063-1.207-2.03zM12.12 15.12A3 3 0 017 13s.879.5 2.5.5c0-1 .5-4 1.25-4.5.5 1 .786 1.293 1.371 1.879A2.99 2.99 0 0113 13a2.99 2.99 0 01-.879 2.121z" clip-rule="evenodd"></path></svg>
              <span class="text-sm font-bold text-amber-700 dark:text-amber-400">${appState.userData.streak || 0}</span>
            </div>
            <button onclick="${appState.isGuest ? `window.actions.showAuthModal('view your profile', () => window.ui.switchView('profile'))` : `window.ui.switchView('profile')`}" class="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center overflow-hidden">
              ${appState.userData.photoURL ? `<img src="${appState.userData.photoURL}" class="w-full h-full object-cover" />` : '<span class="text-sm font-bold text-slate-600 dark:text-slate-300">' + (appState.userData.displayName?.[0] || 'G') + '</span>'}
            </button>
          </div>
        </div>
        <div class="mt-3">
          <div class="flex justify-between text-xs mb-1">
            <span class="text-slate-500 dark:text-slate-400 font-medium">Level ${appState.userData.level || 1}</span>
            <span class="text-killurge-600 dark:text-killurge-400 font-bold">${appState.userData.xp || 0} / ${appState.userData.level * 500 || 500} XP</span>
          </div>
          <div class="h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
            <div class="h-full xp-bar rounded-full progress-fill" style="width: ${xpPercent}%"></div>
          </div>
        </div>
        ${guestBanner}
      </header>`;
}

function renderNav() {
    const items = [
        { id: 'home', label: 'Home', icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>' },
        { id: 'levels', label: 'Levels', icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path></svg>' },
        { id: 'coach', label: 'Coach', icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path></svg>' },
        { id: 'community', label: 'Community', icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>' },
        { id: 'mentors', label: 'Mentors', icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>' },
    ];
    return `
      <nav class="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 px-2 py-2 z-50 max-w-md mx-auto">
        <div class="flex items-center justify-around">
          ${items.map(item => `
            <button onclick="window.ui.switchView('${item.id}')" class="nav-item flex flex-col items-center gap-1 py-1 px-3 rounded-xl ${appState.currentView === item.id ? 'active' : 'text-slate-400 dark:text-slate-500'}">
              <div class="nav-icon w-10 h-10 rounded-xl flex items-center justify-center transition-all">${item.icon}</div>
              <span class="text-[10px] font-semibold">${item.label}</span>
            </button>
          `).join('')}
        </div>
      </nav>`;
}

export function switchView(view) {
    appState.currentView = view;
    const main = document.getElementById('main-content');
    document.querySelectorAll('.nav-item').forEach(el => {
        el.classList.remove('active');
        el.classList.add('text-slate-400');
        el.classList.add('dark:text-slate-500');
    });
    const activeBtn = document.querySelector(`[onclick="window.ui.switchView('${view}')"]`);
    if (activeBtn) { activeBtn.classList.add('active'); activeBtn.classList.remove('text-slate-400'); activeBtn.classList.remove('dark:text-slate-500'); }
    switch (view) {
        case 'home': renderHome(main); break;
        case 'levels': renderLevels(main); break;
        case 'level-detail': renderLevelDetail(main); break;
        case 'coach': renderCoach(main); break;
        case 'community': renderCommunity(main); break;
        case 'mentors': renderMentors(main); break;
        case 'profile': renderProfile(main); break;
    }
}

// ===== HOME =====
export function renderHome(container) {
    const completedCount = appState.tasks.filter(t => t.completed).length;
    const moods = [
        { id: 'great', emoji: '😊', label: 'Great', color: 'motion-gradient-emerald' },
        { id: 'good', emoji: '🙂', label: 'Good', color: 'motion-gradient-3' },
        { id: 'okay', emoji: '😐', label: 'Okay', color: 'motion-gradient-amber' },
        { id: 'struggling', emoji: '😔', label: 'Struggling', color: 'motion-gradient-rose' },
    ];
    const recoveryScore = appState.userData.recoveryScore || 0;
    const scorePercent = Math.min((recoveryScore / 100) * 100, 100);

    container.innerHTML = `
    <div class="space-y-5 pb-6">
      <div class="daily-mystery-card rounded-2xl p-5 shadow-xl relative overflow-hidden">
        <div class="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full -mr-20 -mt-20 spin-slow"></div>
        <div class="absolute bottom-0 left-0 w-32 h-32 bg-purple-500/10 rounded-full -ml-16 -mb-16 spin-slow"></div>
        <div class="relative z-10">
          <div class="flex items-center justify-between mb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-purple-300 bg-white/10 px-3 py-1 rounded-full">Daily Mystery</span>
            <span class="text-2xl">🎁</span>
          </div>
          <h3 class="text-lg font-bold mb-1">${getDailyMysteryTitle()}</h3>
          <p class="text-sm text-purple-200/80 mb-4">${getDailyMysteryDesc()}</p>
          <button onclick="window.actions.requireAuth('claim your mystery drop', window.actions.claimDailyMystery)" class="bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white font-semibold text-sm px-5 py-2.5 rounded-xl transition-all border border-white/10">
            Claim Today's Drop →
          </button>
        </div>
      </div>

      <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-sm">
        <div class="flex items-center justify-between mb-3">
          <div class="flex items-center gap-2">
            <div class="w-8 h-8 rounded-lg motion-gradient-killurge flex items-center justify-center text-sm float-icon">
              <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path></svg>
            </div>
            <span class="text-sm font-bold text-slate-800 dark:text-slate-200">Recovery Score</span>
          </div>
          <span class="text-xl font-bold text-killurge-600 dark:text-killurge-400">${recoveryScore}</span>
        </div>
        <div class="h-2.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
          <div class="h-full rounded-full xp-bar progress-fill" style="width: ${scorePercent}%"></div>
        </div>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-2">${getScoreMessage(recoveryScore)}</p>
      </div>

      <div class="motion-gradient-killurge rounded-2xl p-5 text-white shadow-xl relative overflow-hidden">
        <div class="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full -mr-10 -mt-10 spin-slow"></div>
        <div class="relative z-10">
          <div class="flex items-start justify-between mb-4">
            <div>
              <p class="text-white/80 text-sm font-medium mb-1">Daily Check-in</p>
              <h2 class="text-xl font-bold">${appState.checkInData ? 'You are feeling ' + appState.checkInData.mood + ' today' : 'How are you feeling today?'}</h2>
            </div>
            <div class="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm float-icon">
              <svg class="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clip-rule="evenodd"></path></svg>
            </div>
          </div>
          ${!appState.checkInData ? `
            <div class="grid grid-cols-4 gap-2">
              ${moods.map(m => `
                <button onclick="window.actions.requireAuth('check in', () => window.actions.checkIn('${m.id}'))" class="check-in-btn flex flex-col items-center gap-1.5 bg-white/15 hover:bg-white/25 active:scale-95 rounded-xl py-3 backdrop-blur-sm border border-white/10 transition-all">
                  <span class="text-2xl">${m.emoji}</span><span class="text-xs font-medium">${m.label}</span>
                </button>
              `).join('')}
            </div>
          ` : `
            <div class="bg-white/15 rounded-xl p-4 backdrop-blur-sm border border-white/10">
              <p class="text-sm text-white/80">Check-in recorded! Keep building that streak.</p>
            </div>
          `}
        </div>
      </div>

      <div>
        <div class="flex items-center justify-between mb-3">
          <h3 class="font-bold text-slate-900 dark:text-white">Today's Recovery Tasks</h3>
          <span class="text-xs text-killurge-600 dark:text-killurge-400 font-semibold bg-killurge-50 dark:bg-killurge-900/20 px-2 py-1 rounded-lg">${completedCount}/${appState.tasks.length} Completed</span>
        </div>
        <div class="space-y-2.5">
          ${appState.tasks.map(task => `
            <div onclick="window.actions.requireAuth('complete tasks', () => window.actions.toggleTask('${task.id}'))" class="flex items-center gap-3 rounded-xl p-4 cursor-pointer transition-all active:scale-[0.98] ${task.completed ? 'bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm hover:border-killurge-200 dark:hover:border-killurge-700'}">
              <div class="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${task.completed ? 'bg-emerald-500 text-white' : 'border-2 border-slate-300 dark:border-slate-600'}">${task.completed ? '✓' : ''}</div>
              <div class="flex-1 min-w-0">
                <p class="font-semibold text-sm ${task.completed ? 'text-emerald-900 dark:text-emerald-300 line-through opacity-70' : 'text-slate-800 dark:text-slate-200'}">${task.title}</p>
                ${!task.completed ? `<p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">${task.duration ? task.duration + ' • ' : ''}${task.time}</p>` : ''}
              </div>
              <span class="text-xs font-medium ${task.completed ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}">+${task.xp} XP</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-sm">
          <div class="flex items-center gap-2 mb-2">
            <div class="w-8 h-8 rounded-lg motion-gradient-emerald flex items-center justify-center text-sm float-icon">
              <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path></svg>
            </div>
            <span class="text-xs text-slate-500 dark:text-slate-400 font-medium">Clean Days</span>
          </div>
          <p class="text-2xl font-bold text-slate-900 dark:text-white">${appState.userData.cleanDays || 0}</p>
          <p class="text-xs text-emerald-600 dark:text-emerald-400 mt-1 font-medium">Personal best: ${appState.userData.longestStreak || 0}</p>
        </div>
        <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-sm">
          <div class="flex items-center gap-2 mb-2">
            <div class="w-8 h-8 rounded-lg motion-gradient-3 flex items-center justify-center text-sm float-icon" style="animation-delay:0.3s">
              <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
            </div>
            <span class="text-xs text-slate-500 dark:text-slate-400 font-medium">Triggers Avoided</span>
          </div>
          <p class="text-2xl font-bold text-slate-900 dark:text-white">${appState.userData.triggersAvoided || 0}</p>
          <p class="text-xs text-killurge-600 dark:text-killurge-400 mt-1 font-medium">This week</p>
        </div>
      </div>

      ${appState.dailyInsight ? `
        <div class="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
          <div class="flex items-start gap-3">
            <div class="w-8 h-8 rounded-lg motion-gradient-amber flex items-center justify-center flex-shrink-0 mt-0.5 text-sm float-icon">
              <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path></svg>
            </div>
            <div>
              <p class="font-semibold text-amber-900 dark:text-amber-300 text-sm mb-1">Daily Insight</p>
              <p class="text-sm text-amber-800 dark:text-amber-200 leading-relaxed">${appState.dailyInsight}</p>
            </div>
          </div>
        </div>
      ` : ''}

      <div class="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 border border-indigo-200 dark:border-indigo-800 rounded-xl p-4 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl referral-badge flex items-center justify-center text-lg shadow-lg">🎯</div>
          <div>
            <p class="font-semibold text-slate-800 dark:text-slate-200 text-sm">Refer a friend</p>
            <p class="text-xs text-slate-500 dark:text-slate-400">Get 50 XP & unlock perks</p>
          </div>
        </div>
        <button onclick="window.actions.requireAuth('refer a friend', () => window.actions.showToast('Your referral link: killurge.com/ref/abc123'))" class="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors">Refer</button>
      </div>
    </div>`;
}

function getDailyMysteryTitle() {
    const titles = ['💪 Boost Your Recovery', '🧠 Mindful Moment', '🔥 Extra XP Challenge', '🌟 Daily Affirmation'];
    return titles[Math.floor(Math.random() * titles.length)];
}

function getDailyMysteryDesc() {
    const descs = [
        'Complete one extra task today and earn double XP!',
        'Take 5 minutes for a guided breathing exercise — claim 30 XP.',
        'Share your progress in the community and earn a surprise reward.',
        'Write down one thing you are grateful for today — claim 25 XP.'
    ];
    return descs[Math.floor(Math.random() * descs.length)];
}

function getScoreMessage(score) {
    if (score >= 80) return '🌟 Excellent recovery progress — keep it up!';
    if (score >= 60) return '💪 Good momentum — you are on the right track.';
    if (score >= 40) return '📈 Building steady progress — stay consistent.';
    return '🌱 Every step counts — keep showing up.';
}

function getDailyInsight() {
    const insights = [
        "Urges typically last 15-30 minutes. When triggered, set a timer and engage in a replacement activity.",
        "Your brain is rewiring itself. Every day you resist strengthens the neural pathways for self-control.",
        "HALT: Do not let yourself get too Hungry, Angry, Lonely, or Tired. These states make you vulnerable.",
        "Recovery is not linear. A bad day does not erase your progress. Be patient with yourself.",
        "The opposite of addiction is not sobriety — it is connection. Reach out to your support network today.",
        "Your future self is already thanking you for the choices you make today. Keep going.",
        "Small wins add up. Celebrate every victory, no matter how small.",
        "You are not alone. Thousands of people are walking this path alongside you."
    ];
    return insights[Math.floor(Math.random() * insights.length)];
}

// ===== LEVELS =====
export function renderLevels(container) {
    container.innerHTML = `
    <div class="space-y-4 pb-6">
      <div class="mb-5">
        <h2 class="text-xl font-bold text-slate-900 dark:text-white mb-1">Recovery Path</h2>
        <p class="text-sm text-slate-500 dark:text-slate-400">Complete levels to unlock new programs and features</p>
      </div>
      ${levelPrograms.map((level, i) => {
        const { progress, status } = getLevelStatus(level);
        return `
          <div onclick="${status === 'locked' ? `window.actions.showToast('Complete Level ${levelPrograms[i-1]?.range || ''} first to unlock this')` : `window.ui.openLevelDetail(${level.id})`}" class="level-card bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm relative overflow-hidden cursor-pointer ${status === 'in-progress' ? 'border-2 border-killurge-300 dark:border-killurge-600' : 'border border-slate-200 dark:border-slate-700'} ${status === 'locked' ? 'opacity-75' : ''}">
            ${status === 'in-progress' ? '<div class="absolute top-0 right-0 w-24 h-24 bg-killurge-50 dark:bg-killurge-900/20 rounded-full -mr-8 -mt-8"></div>' : ''}
            <div class="relative z-10">
              <div class="flex items-center justify-between mb-3">
                <div class="flex items-center gap-3">
                  <div class="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg text-white ${status === 'locked' ? 'motion-gradient-slate' : level.icon} ${status === 'in-progress' ? 'pulse-ring' : ''} float-icon" style="animation-delay:${i*0.2}s">
                    ${status === 'locked' ? '<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>' : '<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>'}
                  </div>
                  <div>
                    <span class="text-xs font-bold uppercase tracking-wider ${status === 'locked' ? 'text-slate-400 dark:text-slate-500' : 'text-killurge-600 dark:text-killurge-400'}">Level ${level.range}</span>
                    <h3 class="font-bold ${status === 'locked' ? 'text-slate-500 dark:text-slate-500' : 'text-slate-900 dark:text-white'}">${level.title}</h3>
                  </div>
                </div>
                <div class="flex items-center gap-1 ${status === 'completed' ? 'bg-emerald-50 dark:bg-emerald-900/20' : status === 'in-progress' ? 'bg-killurge-50 dark:bg-killurge-900/20' : 'bg-slate-100 dark:bg-slate-700'} px-3 py-1 rounded-full">
                  <span class="text-xs font-bold ${status === 'completed' ? 'text-emerald-700 dark:text-emerald-400' : status === 'in-progress' ? 'text-killurge-700 dark:text-killurge-400' : 'text-slate-400 dark:text-slate-500'}">
                    ${status === 'completed' ? '✓ Completed' : status === 'in-progress' ? '⟳ In Progress' : '🔒 Locked'}
                  </span>
                </div>
              </div>
              <p class="text-sm mb-3 ${status === 'locked' ? 'text-slate-400 dark:text-slate-500' : 'text-slate-600 dark:text-slate-300'}">${level.desc}</p>
              <div class="flex items-center gap-2">
                <div class="flex-1 h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div class="h-full rounded-full progress-fill ${status === 'locked' ? 'bg-slate-300 dark:bg-slate-600' : status === 'completed' ? 'motion-gradient-emerald' : 'xp-bar'}" style="width: ${progress}%"></div>
                </div>
                <span class="text-xs font-bold ${status === 'locked' ? 'text-slate-400 dark:text-slate-500' : status === 'completed' ? 'text-emerald-600 dark:text-emerald-400' : 'text-killurge-600 dark:text-killurge-400'}">${progress}%</span>
              </div>
              ${level.tags ? `<div class="mt-3 flex flex-wrap gap-2">${level.tags.map(t => `<span class="text-xs bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-1 rounded-lg font-medium">${t}</span>`).join('')}</div>` : ''}
            </div>
          </div>
        `}).join('')}
    </div>`;
}

// ===== LEVEL DETAIL =====
export function openLevelDetail(levelId) {
    window.actions.requireAuth('start this level', () => {
        appState.currentView = 'level-detail';
        appState.currentLevelId = levelId;
        renderLevelDetail(document.getElementById('main-content'));
    });
}

export function renderLevelDetail(container) {
    const level = levelPrograms.find(l => l.id === appState.currentLevelId);
    if (!level) { switchView('levels'); return; }
    const { done, total, progress, status } = getLevelStatus(level);
    container.innerHTML = `
    <div class="space-y-5 pb-6">
      <button onclick="window.ui.switchView('levels')" class="flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path></svg>
        Back to Levels
      </button>
      <div>
        <span class="text-xs font-bold uppercase tracking-wider text-killurge-600 dark:text-killurge-400">Level ${level.range}</span>
        <h2 class="text-xl font-bold text-slate-900 dark:text-white mb-1">${level.title}</h2>
        <p class="text-sm text-slate-500 dark:text-slate-400">${level.desc}</p>
      </div>
      <div class="flex items-center gap-2">
        <div class="flex-1 h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
          <div class="h-full rounded-full progress-fill ${status === 'completed' ? 'motion-gradient-emerald' : 'xp-bar'}" style="width: ${progress}%"></div>
        </div>
        <span class="text-xs font-bold text-killurge-600 dark:text-killurge-400">${done}/${total}</span>
      </div>
      ${status === 'completed' ? `
        <div class="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 rounded-xl p-4 flex items-center gap-3">
          <span class="text-2xl">🎉</span>
          <p class="text-sm text-emerald-800 dark:text-emerald-300 font-medium">Level complete! ${levelPrograms.find(l => l.id === level.id + 1) ? 'The next level is unlocked.' : 'You have completed the full recovery path.'}</p>
        </div>
      ` : ''}
      <div class="space-y-3">
        ${level.exercises.map(ex => renderExerciseCard(ex, level)).join('')}
      </div>
      ${renderCommunityPreview(level)}
    </div>`;
}

function renderCommunityPreview(level) {
    const peers = communityPreview.filter(p => p.levelId === level.id);
    if (!peers.length) return '';
    return `
    <div class="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700">
      <div class="flex items-center justify-between mb-3">
        <h4 class="font-bold text-sm text-slate-800 dark:text-slate-200">Who else is on this level</h4>
        <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-full">Preview</span>
      </div>
      <div class="space-y-2">
        ${peers.map(p => `
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-full motion-gradient-killurge flex items-center justify-center text-white text-xs font-bold flex-shrink-0">${p.initial}</div>
            <p class="text-sm text-slate-600 dark:text-slate-300">${p.name} <span class="text-slate-400 dark:text-slate-500">— ${p.status}</span></p>
          </div>
        `).join('')}
      </div>
      <p class="text-[11px] text-slate-400 dark:text-slate-500 mt-3">Illustrative for now — real community activity will show here as more people join Killurge.</p>
    </div>`;
}

function renderExerciseCard(ex, level) {
    const isDone = appState.levelProgress.completedExercises.includes(ex.id);
    const wrapClasses = `rounded-xl p-4 transition-all ${isDone ? 'bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm'}`;
    const headerHtml = `
    <div class="flex items-start gap-3 mb-3">
      <div class="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 transition-all ${isDone ? 'bg-emerald-500 text-white' : 'border-2 border-slate-300 dark:border-slate-600'}">${isDone ? '✓' : ''}</div>
      <div class="flex-1 min-w-0">
        <p class="font-semibold text-sm ${isDone ? 'text-emerald-900 dark:text-emerald-300' : 'text-slate-800 dark:text-slate-200'}">${ex.title}</p>
        <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">${ex.detail}</p>
      </div>
      <span class="text-xs font-medium flex-shrink-0 ${isDone ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'} bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded-lg">${ex.type}</span>
    </div>`;

    if (ex.interaction === 'reflect') {
        const data = appState.exerciseData[ex.id] || {};
        const reminderOn = !!data.reminder;
        return `<div class="${wrapClasses}">${headerHtml}
          <textarea id="refl-${ex.id}" rows="3" placeholder="${ex.placeholder || 'Type your answer...'}" class="w-full text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2.5 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-killurge-500 resize-none">${data.text || ''}</textarea>
          <div class="flex items-center gap-2 mt-2.5">
            <button onclick="window.actions.saveReflection('${ex.id}', ${level.id})" class="flex-1 motion-gradient-killurge text-white text-xs font-bold py-2.5 rounded-lg">${isDone ? 'Update' : 'Save & Complete'}</button>
            <button onclick="window.actions.toggleReminder('${ex.id}')" title="Remind me" class="w-9 h-9 flex-shrink-0 rounded-lg flex items-center justify-center ${reminderOn ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-slate-100 dark:bg-slate-700'}">
              <span class="text-sm">${reminderOn ? '🔔' : '🔕'}</span>
            </button>
          </div>
        </div>`;
    }

    if (ex.interaction === 'journal') {
        const data = appState.exerciseData[ex.id] || { entries: [] };
        const entries = data.entries || [];
        const target = ex.target || 3;
        return `<div class="${wrapClasses}">${headerHtml}
          <div class="flex items-center gap-2 mb-2.5">
            <div class="flex-1 h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden"><div class="h-full xp-bar rounded-full" style="width:${Math.min((entries.length/target)*100,100)}%"></div></div>
            <span class="text-xs font-bold text-killurge-600 dark:text-killurge-400 flex-shrink-0">${entries.length}/${target}</span>
          </div>
          ${entries.length ? `<div class="space-y-1.5 mb-2.5 max-h-28 overflow-y-auto">${entries.slice().reverse().map(e => `<div class="text-xs bg-slate-50 dark:bg-slate-700 rounded-lg px-2.5 py-1.5 text-slate-600 dark:text-slate-300">${e.note ? e.note + ' — ' : ''}${new Date(e.date).toLocaleDateString()}</div>`).join('')}</div>` : ''}
          <div class="flex gap-2">
            <input id="journal-note-${ex.id}" type="text" placeholder="Quick note (optional)" class="flex-1 text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-killurge-500" />
            <button onclick="window.actions.addJournalEntry('${ex.id}', ${level.id})" class="motion-gradient-killurge text-white text-xs font-bold px-4 rounded-lg flex-shrink-0">Log today</button>
          </div>
        </div>`;
    }

    if (ex.interaction === 'video') {
        const data = appState.exerciseData[ex.id] || { answers: [] };
        const answers = data.answers || [];
        return `<div class="${wrapClasses}">${headerHtml}
          <div class="rounded-lg overflow-hidden mb-3 bg-black" style="aspect-ratio:16/9">
            <iframe class="w-full h-full" src="https://www.youtube.com/embed/${ex.videoId}" title="${ex.title}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
          </div>
          <div class="space-y-3">
            ${ex.questions.map((q, qi) => `
              <div>
                <p class="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">${qi+1}. ${q.q}</p>
                <div class="grid grid-cols-1 gap-1.5">
                  ${q.options.map((opt, oi) => {
                    const selected = answers[qi];
                    const isSelected = selected === oi;
                    const showFeedback = selected !== undefined;
                    let cls = 'bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-600';
                    if (showFeedback && isSelected && oi === q.correct) cls = 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700';
                    else if (showFeedback && isSelected) cls = 'bg-rose-100 dark:bg-rose-900/30 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-700';
                    else if (showFeedback && oi === q.correct) cls = 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800';
                    return `<button ${showFeedback ? 'disabled' : ''} onclick="window.actions.answerVideoQuestion('${ex.id}', ${qi}, ${oi}, ${level.id})" class="text-left text-xs px-3 py-2 rounded-lg border ${cls}">${opt}</button>`;
                  }).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        </div>`;
    }

    if (ex.interaction === 'action') {
        return `<div class="${wrapClasses}">${headerHtml}
          <button onclick="window.actions.runExerciseAction('${ex.id}', '${ex.actionView}', ${level.id})" class="w-full motion-gradient-killurge text-white text-xs font-bold py-2.5 rounded-lg">${ex.actionLabel}</button>
        </div>`;
    }

    return `<div class="${wrapClasses}">${headerHtml}</div>`;
}

// ===== COACH =====
export function renderCoach(container) {
    container.innerHTML = `
    <div class="space-y-4 pb-6">
      <div class="mb-4">
        <h2 class="text-xl font-bold text-slate-900 dark:text-white mb-1">AI Coach</h2>
        <p class="text-sm text-slate-500 dark:text-slate-400">Your 24/7 accountability partner</p>
      </div>
      <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm overflow-hidden">
        <div class="motion-gradient-killurge px-5 py-4 flex items-center gap-3">
          <div class="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm float-icon">
            <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path></svg>
          </div>
          <div>
            <h3 class="font-bold text-white">Killurge Coach</h3>
            <div class="flex items-center gap-1.5">
              <span class="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
              <span class="text-xs text-white/80">Online now</span>
            </div>
          </div>
        </div>
        <div id="chat-messages" class="p-4 space-y-4 h-80 overflow-y-auto hide-scrollbar bg-slate-50 dark:bg-slate-900/50">
          <div class="flex gap-3">
            <div class="w-8 h-8 rounded-full motion-gradient-killurge flex items-center justify-center flex-shrink-0">
              <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path></svg>
            </div>
            <div class="bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm max-w-[80%]">
              <p class="text-sm text-slate-700 dark:text-slate-200">Hey ${appState.userData?.displayName?.split(' ')[0] || 'there'}! I am your Killurge Coach. I am here to support your recovery journey. How are you feeling today?</p>
              <span class="text-xs text-slate-400 dark:text-slate-500 mt-1 block">${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
            </div>
          </div>
        </div>
        <div class="p-3 border-t border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800">
          <div class="flex gap-2">
            <input type="text" id="chat-input" placeholder="Type a message..." 
              class="flex-1 bg-slate-100 dark:bg-slate-700 border-0 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:ring-2 focus:ring-killurge-300 focus:outline-none"
              onkeypress="if(event.key==='Enter') window.actions.sendChatMessage()" />
            <button onclick="window.actions.sendChatMessage()" class="w-12 h-12 motion-gradient-killurge hover:opacity-90 text-white rounded-xl flex items-center justify-center transition-opacity text-lg">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
            </button>
          </div>
          <div class="flex gap-2 mt-2 overflow-x-auto hide-scrollbar pb-1">
            ${['I need motivation', 'Feeling triggered', 'Had a relapse', 'Cannot sleep'].map(r => `
              <button onclick="window.actions.quickReply('${r}')" class="whitespace-nowrap text-xs bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 px-3 py-1.5 rounded-full transition-colors">${r}</button>
            `).join('')}
          </div>
        </div>
      </div>
      <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-sm">
        <div class="flex items-center gap-2 mb-3">
          <div class="w-6 h-6 rounded motion-gradient-4 flex items-center justify-center">
            <svg class="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
          </div>
          <h3 class="font-bold text-slate-900 dark:text-white text-sm">Your Patterns</h3>
        </div>
        <div class="space-y-3">
          <div class="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-100 dark:border-amber-800">
            <div class="w-6 h-6 rounded motion-gradient-amber flex items-center justify-center flex-shrink-0 mt-0.5">
              <svg class="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
            </div>
            <div>
              <p class="text-sm font-semibold text-amber-800 dark:text-amber-300">High-risk time detected</p>
              <p class="text-xs text-amber-700 dark:text-amber-400 mt-0.5">You tend to struggle most between 8-10 PM. Consider scheduling an activity during this window.</p>
            </div>
          </div>
          <div class="flex items-start gap-3 p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg border border-emerald-100 dark:border-emerald-800">
            <div class="w-6 h-6 rounded motion-gradient-emerald flex items-center justify-center flex-shrink-0 mt-0.5">
              <svg class="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
            </div>
            <div>
              <p class="text-sm font-semibold text-emerald-800 dark:text-emerald-300">Strongest coping mechanism</p>
              <p class="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">Cold showers and walks are your most effective trigger avoidance tools (85% success rate).</p>
            </div>
          </div>
        </div>
      </div>
    </div>`;
}

// ===== COMMUNITY =====
export async function renderCommunity(container) {
    let posts = [];
    if (!appState.isGuest) {
        try {
            const snapshot = await db.collection('posts').orderBy('createdAt', 'desc').limit(20).get();
            if (!snapshot.empty) posts = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (e) {}
    }
    if (posts.length === 0) {
        posts = [
            { id: '1', author: 'RecoveryWarrior', avatar: 'R', avatarColor: 'motion-gradient-emerald',
                streak: '30 days clean', time: '2h ago', tag: 'Victory',
                tagColor: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400',
                content: 'Just hit 30 days! Last month was the hardest of my life, but I finally feel like I am in control. The daily check-ins and this community have been my lifeline. Thank you all.',
                likes: 48, comments: 12, shares: 3 },
            { id: '2', author: 'SeekingHope', avatar: 'S', avatarColor: 'motion-gradient-amber', streak: 'Day 3',
                time: '5h ago', tag: 'Struggle',
                tagColor: 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400',
                content: 'Had a rough night. Could not sleep and the urges were overwhelming. I did not relapse but I came close. Does anyone have tips for insomnia during early recovery?',
                likes: 24, comments: 8, shares: 1 },
            { id: '3', author: 'MentorMike', avatar: 'M', avatarColor: 'motion-gradient-killurge',
                streak: 'Verified Mentor', time: '1d ago', tag: 'Advice',
                tagColor: 'bg-killurge-50 dark:bg-killurge-900/20 text-killurge-600 dark:text-killurge-400',
                content: 'A reminder for everyone: relapse is not failure, it is data. Every setback teaches you something about your triggers. The key is to analyze what happened and adjust your plan. You have got this.',
                likes: 156, comments: 34, shares: 19 }
        ];
    }
    container.innerHTML = `
    <div class="space-y-4 pb-6">
      <div class="mb-4">
        <h2 class="text-xl font-bold text-slate-900 dark:text-white mb-1">Community</h2>
        <p class="text-sm text-slate-500 dark:text-slate-400">Anonymous support, real connection</p>
      </div>
      <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-sm">
        <div class="flex gap-3">
          <div class="w-10 h-10 rounded-full motion-gradient-killurge flex items-center justify-center flex-shrink-0">
            <span class="text-white font-bold text-sm">${appState.userData?.displayName?.[0] || 'G'}</span>
          </div>
          <div class="flex-1">
            <textarea id="post-input" placeholder="Share your progress or ask for support..." 
              class="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white resize-none focus:ring-2 focus:ring-killurge-300 focus:outline-none h-20"></textarea>
            <div class="flex justify-between items-center mt-2">
              <div class="flex gap-2 text-slate-400">
                <button class="hover:text-killurge-500"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg></button>
                <button class="hover:text-killurge-500"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14"></path></svg></button>
              </div>
              <button onclick="window.actions.requireAuth('post in the community', window.actions.createPost)" class="bg-killurge-500 hover:bg-killurge-600 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors">Post</button>
            </div>
          </div>
        </div>
      </div>
      <div class="space-y-4">
        ${posts.map((post, i) => `
          <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-sm slide-up" style="animation-delay: ${i * 100}ms">
            <div class="flex items-center justify-between mb-3">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-full ${post.avatarColor} flex items-center justify-center float-icon" style="animation-delay:${i*0.3}s">
                  <span class="text-white font-bold text-sm">${post.avatar}</span>
                </div>
                <div>
                  <p class="font-semibold text-slate-900 dark:text-white text-sm">${post.author}</p>
                  <p class="text-xs text-slate-500 dark:text-slate-400">${post.streak} • ${post.time}</p>
                </div>
              </div>
              <span class="text-xs ${post.tagColor} px-2 py-1 rounded-lg font-medium">${post.tag}</span>
            </div>
            <p class="text-sm text-slate-700 dark:text-slate-300 leading-relaxed mb-3">${post.content}</p>
            <div class="flex items-center gap-4 text-slate-400 dark:text-slate-500">
              <button onclick="window.actions.requireAuth('like posts', () => {})" class="flex items-center gap-1.5 hover:text-rose-500 transition-colors">
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clip-rule="evenodd"></path></svg>
                <span class="text-xs font-medium">${post.likes}</span>
              </button>
              <button class="flex items-center gap-1.5 hover:text-killurge-500 transition-colors">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg>
                <span class="text-xs font-medium">${post.comments}</span>
              </button>
              <button class="flex items-center gap-1.5 hover:text-killurge-500 transition-colors">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"></path></svg>
                <span class="text-xs font-medium">${post.shares}</span>
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>`;
}

// ===== MENTORS =====
export function renderMentors(container) {
    const mentors = [
        { id: '1', name: 'Dr. Sarah Chen', initial: 'D', color: 'motion-gradient-killurge',
            title: 'Clinical Psychologist', experience: '8 years experience', rating: 4.9, reviews: 127,
            specialties: ['Pornography', 'Behavioral Therapy', 'CBT'], price: 75 },
        { id: '2', name: 'James Rodriguez', initial: 'J', color: 'motion-gradient-emerald',
            title: 'Recovery Coach', experience: '5 years sober', rating: 4.8, reviews: 89,
            specialties: ['Alcohol', 'Peer Support', '12-Step'], price: 50 },
        { id: '3', name: 'Aisha Patel', initial: 'A', color: 'motion-gradient-4', title: 'Licensed Therapist',
            experience: 'Digital Wellness Specialist', rating: 4.7, reviews: 64,
            specialties: ['Social Media', 'Digital Detox', 'Mindfulness'], price: 65 },
        { id: '4', name: 'Marcus Thompson', initial: 'M', color: 'motion-gradient-amber',
            title: 'Addiction Counselor', experience: '12 years experience', rating: 4.9, reviews: 203,
            specialties: ['Smoking', 'Nicotine', 'Group Therapy'], price: 60 },
    ];
    container.innerHTML = `
    <div class="space-y-4 pb-6">
      <div class="mb-4">
        <h2 class="text-xl font-bold text-slate-900 dark:text-white mb-1">Mentors</h2>
        <p class="text-sm text-slate-500 dark:text-slate-400">Book sessions with verified professionals</p>
      </div>
      <div class="relative">
        <span class="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
        </span>
        <input type="text" placeholder="Search by specialty or name..." 
          class="w-full bg-slate-100 dark:bg-slate-700 border-0 rounded-xl pl-10 pr-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:ring-2 focus:ring-killurge-300 focus:outline-none" />
      </div>
      <div class="flex gap-2 overflow-x-auto hide-scrollbar pb-1">
        ${['All', 'Pornography', 'Alcohol', 'Smoking', 'Digital'].map(cat => `
          <button class="whitespace-nowrap px-4 py-1.5 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold rounded-full hover:bg-slate-200 dark:hover:bg-slate-600">${cat}</button>
        `).join('')}
      </div>
      <div class="space-y-4">
        ${mentors.map((mentor, i) => `
          <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-sm transition-all hover:shadow-md">
            <div class="flex items-start gap-4">
              <div class="w-16 h-16 rounded-2xl ${mentor.color} flex items-center justify-center flex-shrink-0 float-icon" style="animation-delay:${i*0.2}s">
                <span class="text-white font-bold text-2xl">${mentor.initial}</span>
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 mb-1">
                  <h3 class="font-bold text-slate-900 dark:text-white">${mentor.name}</h3>
                  <span class="text-xs bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                    <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path></svg>
                    Verified
                  </span>
                </div>
                <p class="text-xs text-slate-500 dark:text-slate-400 mb-2">${mentor.title} • ${mentor.experience}</p>
                <div class="flex items-center gap-1 mb-2">
                  <svg class="w-4 h-4 text-amber-400" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path></svg>
                  <span class="text-sm font-bold text-slate-900 dark:text-white">${mentor.rating}</span>
                  <span class="text-xs text-slate-500 dark:text-slate-400">(${mentor.reviews} reviews)</span>
                </div>
                <div class="flex flex-wrap gap-1.5 mb-3">
                  ${mentor.specialties.map(s => `<span class="text-xs bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-1 rounded-lg font-medium">${s}</span>`).join('')}
                </div>
                <div class="flex items-center justify-between">
                  <div><span class="text-lg font-bold text-slate-900 dark:text-white">$${mentor.price}</span><span class="text-xs text-slate-500 dark:text-slate-400">/session</span></div>
                  <button onclick="window.actions.requireAuth('book a mentor', () => window.ui.showBookingModal('${mentor.name}', ${mentor.price}))" class="bg-killurge-500 hover:bg-killurge-600 text-white text-sm font-semibold px-5 py-2 rounded-xl transition-colors">Book Now</button>
                </div>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>`;
}

export function showBookingModal(name, price) {
    const modal = document.createElement('div');
    modal.id = 'booking-modal';
    modal.className = 'fixed inset-0 z-50 flex items-end justify-center';
    modal.innerHTML = `
    <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" onclick="window.actions.closeBookingModal()"></div>
    <div class="relative bg-white dark:bg-slate-800 rounded-t-3xl p-6 w-full max-w-md mx-auto modal-content">
      <div class="w-12 h-1.5 bg-slate-200 dark:bg-slate-600 rounded-full mx-auto mb-6"></div>
      <h3 class="text-lg font-bold text-slate-900 dark:text-white mb-1">Book Session</h3>
      <p class="text-sm text-slate-500 dark:text-slate-400 mb-4">with ${name}</p>
      <div class="mb-4">
        <label class="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2 block">Select Date</label>
        <div class="flex gap-2 overflow-x-auto hide-scrollbar pb-2">
          ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d, i) => `
            <button class="flex-shrink-0 w-14 h-16 ${i === 0 ? 'motion-gradient-killurge text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'} rounded-xl flex flex-col items-center justify-center">
              <span class="text-xs opacity-80">${d}</span>
              <span class="text-lg font-bold">${23 + i}</span>
            </button>
          `).join('')}
        </div>
      </div>
      <div class="mb-6">
        <label class="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2 block">Select Time</label>
        <div class="grid grid-cols-3 gap-2">
          ${['9:00 AM', '10:00 AM', '11:00 AM', '2:00 PM', '3:00 PM', '4:00 PM'].map((t, i) => `
            <button class="py-2 px-3 ${i === 1 ? 'motion-gradient-killurge text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'} rounded-lg text-xs font-medium transition-colors">${t}</button>
          `).join('')}
        </div>
      </div>
      <button onclick="window.actions.confirmBooking('${name}')" class="w-full motion-gradient-killurge hover:opacity-90 text-white font-bold py-4 rounded-xl transition-opacity">Confirm Booking — $${price}</button>
      <button onclick="window.actions.closeBookingModal()" class="w-full text-slate-500 dark:text-slate-400 font-medium py-3 mt-2 text-sm">Cancel</button>
    </div>`;
    document.body.appendChild(modal);
}

// ===== PROFILE =====
export function renderProfile(container) {
    container.innerHTML = `
    <div class="space-y-6 pb-6">
      <div class="text-center">
        <div class="w-20 h-20 rounded-full motion-gradient-killurge mx-auto flex items-center justify-center mb-3 shadow-lg float-icon">
          ${appState.userData?.photoURL ? `<img src="${appState.userData.photoURL}" class="w-full h-full rounded-full object-cover" />` : `<span class="text-white font-bold text-2xl">${appState.userData?.displayName?.[0] || 'G'}</span>`}
        </div>
        <h2 class="text-xl font-bold text-slate-900 dark:text-white">${appState.userData?.displayName || 'Guest'}</h2>
        <p class="text-sm text-slate-500 dark:text-slate-400">${appState.isGuest ? 'Browsing as guest' : 'Member since ' + new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</p>
        <div class="flex items-center justify-center gap-2 mt-2">
          <span class="text-xs bg-killurge-50 dark:bg-killurge-900/20 text-killurge-600 dark:text-killurge-400 px-3 py-1 rounded-full font-semibold">Level ${appState.userData?.level || 1}</span>
          <span class="text-xs bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 px-3 py-1 rounded-full font-semibold">${appState.userData?.streak || 0} Day Streak</span>
          <span class="text-xs bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 px-3 py-1 rounded-full font-semibold">Score ${appState.userData?.recoveryScore || 0}</span>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 text-center shadow-sm">
          <div class="w-8 h-8 rounded-lg motion-gradient-killurge mx-auto mb-2 flex items-center justify-center text-sm float-icon">
            <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"></path></svg>
          </div>
          <p class="text-2xl font-bold text-slate-900 dark:text-white">${appState.userData?.xp || 0}</p>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Total XP</p>
        </div>
        <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 text-center shadow-sm">
          <div class="w-8 h-8 rounded-lg motion-gradient-emerald mx-auto mb-2 flex items-center justify-center text-sm float-icon" style="animation-delay:0.2s">
            <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          </div>
          <p class="text-2xl font-bold text-slate-900 dark:text-white">${appState.userData?.completedTasks || 0}</p>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Tasks Done</p>
        </div>
        <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 text-center shadow-sm">
          <div class="w-8 h-8 rounded-lg motion-gradient-4 mx-auto mb-2 flex items-center justify-center text-sm float-icon" style="animation-delay:0.4s">
            <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg>
          </div>
          <p class="text-2xl font-bold text-slate-900 dark:text-white">${appState.isGuest ? '—' : '8'}</p>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Posts</p>
        </div>
        <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 text-center shadow-sm">
          <div class="w-8 h-8 rounded-lg motion-gradient-amber mx-auto mb-2 flex items-center justify-center text-sm float-icon" style="animation-delay:0.6s">
            <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
          </div>
          <p class="text-2xl font-bold text-slate-900 dark:text-white">${appState.isGuest ? '—' : '3'}</p>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Sessions</p>
        </div>
      </div>
      <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm overflow-hidden">
        <div class="p-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-sm">
              <svg class="w-4 h-4 text-slate-600 dark:text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path></svg>
            </div>
            <span class="text-sm font-semibold text-slate-800 dark:text-slate-200">Notifications</span>
          </div>
          <div class="w-11 h-6 bg-killurge-500 rounded-full relative"><div class="w-5 h-5 bg-white rounded-full absolute top-0.5 right-0.5 shadow-sm"></div></div>
        </div>
        <div class="p-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-sm">
              <svg class="w-4 h-4 text-slate-600 dark:text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path></svg>
            </div>
            <span class="text-sm font-semibold text-slate-800 dark:text-slate-200">Dark Mode</span>
          </div>
          <button onclick="window.state.toggleDarkMode()" class="w-11 h-6 ${appState.darkMode ? 'bg-killurge-500' : 'bg-slate-300'} rounded-full relative transition-colors"><div class="w-5 h-5 bg-white rounded-full absolute top-0.5 ${appState.darkMode ? 'right-0.5' : 'left-0.5'} shadow-sm transition-all"></div></button>
        </div>
        <div class="p-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-sm">
              <svg class="w-4 h-4 text-slate-600 dark:text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
            </div>
            <span class="text-sm font-semibold text-slate-800 dark:text-slate-200">Privacy Mode</span>
          </div>
          <div class="w-11 h-6 bg-killurge-500 rounded-full relative"><div class="w-5 h-5 bg-white rounded-full absolute top-0.5 right-0.5 shadow-sm"></div></div>
        </div>
        <div class="p-4 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-900/20 flex items-center justify-center text-sm">
              <svg class="w-4 h-4 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"></path></svg>
            </div>
            <div>
              <span class="text-sm font-semibold text-slate-800 dark:text-slate-200">Premium Plan</span>
              <p class="text-xs text-slate-500 dark:text-slate-400">Free Tier</p>
            </div>
          </div>
          <button class="text-xs bg-killurge-500 text-white px-3 py-1.5 rounded-lg font-semibold hover:bg-killurge-600 transition-colors">Upgrade</button>
        </div>
      </div>
      ${appState.isGuest ? `
        <button onclick="window.actions.showAuthModal('access your full profile', () => {})" class="w-full motion-gradient-killurge hover:opacity-90 text-white font-bold py-4 rounded-xl transition-opacity flex items-center justify-center gap-2">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"></path></svg>
          Sign In to Unlock Full Profile
        </button>
      ` : `
        <button onclick="window.actions.signOutUser()" class="w-full bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 font-semibold py-3 rounded-xl text-sm hover:bg-rose-100 dark:hover:bg-rose-900/30 transition-colors flex items-center justify-center gap-2">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
          Sign Out
        </button>
      `}
    </div>`;
}

// Expose to window
window.ui = {
    renderApp, switchView, renderHome, renderLevels, renderLevelDetail, openLevelDetail,
    renderCoach, renderCommunity, renderMentors, renderProfile, showBookingModal
};
window.state = { toggleDarkMode, getLevelStatus };
