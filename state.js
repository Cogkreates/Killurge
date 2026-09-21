// state.js
import { firebaseConfig } from './config.js';
import { tasks, guestUserData } from './config.js';

firebase.initializeApp(firebaseConfig);
export const auth = firebase.auth();
export const db = firebase.firestore();

export let appState = {
    currentUser: null,
    userData: { ...guestUserData },
    currentView: 'home',
    currentLevelId: null,
    isGuest: true,
    darkMode: false,
    checkInData: null,
    dailyInsight: "",
    tasks: [...tasks],
    levelProgress: { completedExercises: [], unlockedLevel: 1 },
    exerciseData: {},
};

// Load from localStorage
function loadState() {
    const savedDark = localStorage.getItem('killurge-dark');
    if (savedDark !== null) appState.darkMode = savedDark === 'true';
    else appState.darkMode = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    const savedProgress = localStorage.getItem('killurge-level-progress');
    if (savedProgress) try { appState.levelProgress = JSON.parse(savedProgress); } catch(e) {}
    
    const savedExercise = localStorage.getItem('killurge-exercise-data');
    if (savedExercise) try { appState.exerciseData = JSON.parse(savedExercise); } catch(e) {}
}
loadState();

export function saveState() {
    localStorage.setItem('killurge-level-progress', JSON.stringify(appState.levelProgress));
    localStorage.setItem('killurge-exercise-data', JSON.stringify(appState.exerciseData));
    localStorage.setItem('killurge-dark', appState.darkMode);
}

export function updateUserData(data) {
    if (appState.isGuest) { appState.userData = { ...appState.userData, ...data }; return Promise.resolve(); }
    if (!appState.currentUser) return Promise.resolve();
    return db.collection('users').doc(appState.currentUser.uid).update(data)
        .then(() => { appState.userData = { ...appState.userData, ...data }; });
}

export function toggleDarkMode() {
    appState.darkMode = !appState.darkMode;
    applyDarkMode();
    window.ui.renderApp();
}

export function applyDarkMode() {
    if (appState.darkMode) document.body.classList.add('dark');
    else document.body.classList.remove('dark');
    saveState();
}

export function getLevelStatus(level) {
    const total = level.exercises.length;
    const done = level.exercises.filter(e => appState.levelProgress.completedExercises.includes(e.id)).length;
    const progress = total ? Math.round((done / total) * 100) : 0;
    let status;
    if (level.id > appState.levelProgress.unlockedLevel) status = 'locked';
    else if (progress === 100) status = 'completed';
    else status = 'in-progress';
    return { done, total, progress, status };
}
