// config.js
export const firebaseConfig = {
    apiKey: "AIzaSyAFruLOXviLzTYA78WpEWavjxP-LHfe4jI", // Firebase config is safe to be public
    authDomain: "killurge-bc2da.firebaseapp.com",
    projectId: "killurge-bc2da",
    storageBucket: "killurge-bc2da.firebasestorage.app",
    messagingSenderId: "321731738892",
    appId: "1:321731738892:web:843194ec09a73e16d61d29"
};

// CRITICAL: This points to your secure backend proxy, NOT Google directly.
// Change this to your production URL (e.g., https://your-api.vercel.app) when deploying.
export const API_BASE = 'http://localhost:3000'; 

export const levelPrograms = [
    { id: 1, range: '1-3', title: 'Recovery Foundation', icon: 'motion-gradient-emerald', desc: 'Trigger awareness and habit setup', exercises: [{ id: 'l1e1', title: 'Write your top 3 triggers', type: 'Reflect', interaction: 'reflect', detail: 'Be specific.', placeholder: 'e.g., Being alone late at night...' }] },
    { id: 2, range: '4-7', title: 'Addiction-Specific Tracks', icon: 'motion-gradient-killurge', desc: 'Targeted coping mechanisms', exercises: [{ id: 'l2e1', title: 'Map a trigger chain', type: 'Reflect', interaction: 'reflect', detail: 'Trigger -> Thought -> Behavior', placeholder: 'Trigger: ...\nThought: ...\nBehavior: ...' }] }
];
