// state.js
import { firebaseConfig } from './config.js';

firebase.initializeApp(firebaseConfig);
export const auth = firebase.auth();
export const db = firebase.firestore();

export let appState = {
    currentUser: null,
    userData: { displayName: 'Guest', level: 1, xp: 320, streak: 3, cleanDays: 3, recoveryScore: 72 },
    currentView: 'home',
    currentLevelId: null,
    isGuest: true,
    darkMode: localStorage.getItem('killurge-dark') === 'true',
    levelProgress: JSON.parse(localStorage.getItem('killurge-level-progress') || '{"completedExercises":[],"unlockedLevel":1}'),
    exerciseData: JSON.parse(localStorage.getItem('killurge-exercise-data') || '{}')
};

export function saveState() {
    localStorage.setItem('killurge-level-progress', JSON.stringify(appState.levelProgress));
    localStorage.setItem('killurge-exercise-data', JSON.stringify(appState.exerciseData));
    localStorage.setItem('killurge-dark', appState.darkMode);
}

export function updateUserData(data) {
    if (appState.isGuest) {
        appState.userData = { ...appState.userData, ...data };
        return Promise.resolve();
    }
    return db.collection('users').doc(appState.currentUser.uid).update(data)
        .then(() => { appState.userData = { ...appState.userData, ...data }; });
}

export function toggleDarkMode() {
    appState.darkMode = !appState.darkMode;
    if (appState.darkMode) document.body.classList.add('dark');
    else document.body.classList.remove('dark');
    saveState();
}
