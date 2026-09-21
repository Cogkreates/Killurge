// config.js
export const firebaseConfig = {
    apiKey: "AIzaSyAFruLOXviLzTYA78WpEWavjxP-LHfe4jI",
    authDomain: "killurge-bc2da.firebaseapp.com",
    projectId: "killurge-bc2da",
    storageBucket: "killurge-bc2da.firebasestorage.app",
    messagingSenderId: "321731738892",
    appId: "1:321731738892:web:843194ec09a73e16d61d29",
    measurementId: "G-R4V1B2T5F8"
};

// SECURE: Points to your backend proxy, NOT Google directly
export const API_BASE = 'http://localhost:3000';

export const tasks = [
    { id: '1', title: 'Morning meditation (10 min)', xp: 50, completed: false, time: '7:00 AM' },
    { id: '2', title: 'Journal your triggers', xp: 30, completed: false, time: '8:30 AM' },
    { id: '3', title: 'Read recovery article', xp: 40, completed: false, time: '12:00 PM' },
    { id: '4', title: 'Evening reflection exercise', xp: 60, completed: false, time: 'Before bed', duration: '15 min' },
    { id: '5', title: 'Connect with accountability partner', xp: 40, completed: false, time: 'Anytime' },
];

export const guestUserData = {
    displayName: 'Guest', email: null, photoURL: null, level: 1, xp: 320, streak: 3,
    longestStreak: 5, cleanDays: 3, totalTasks: 12, completedTasks: 8, triggersAvoided: 7,
    lastCheckIn: new Date().toISOString(), checkInStreak: 3, recoveryScore: 72,
    joinedDate: new Date().toISOString(),
};

export const levelPrograms = [{
    id: 1, range: '1-3', title: 'Recovery Foundation', icon: 'motion-gradient-emerald',
    desc: 'Trigger awareness, self-discipline, and habit tracking setup',
    exercises: [
        { id: 'l1e1', title: 'Write down your top 3 triggers', type: 'Reflect', interaction: 'reflect',
            detail: 'What people, places, emotions, or situations set off your urges the most? Be specific.',
            placeholder: 'e.g. Being alone late at night, arguments with my brother...' },
        { id: 'l1e2', title: 'Keep a daily urge log', type: 'Journal', interaction: 'journal', target: 3,
            detail: 'Every time you feel an urge, log it: what triggered it and how strong it felt (1-5).' },
        { id: 'l1e3', title: 'Watch: Break the craving cycle', type: 'Video', interaction: 'video',
            detail: 'Dr. Judson Brewer (TED) on why fighting a craving head-on backfires.',
            videoId: '-moW9jvvMr4',
            questions: [
                { q: 'What does Dr. Brewer suggest doing when a craving hits?', options: ['Distract yourself', 'Get curious and pay close attention', 'Do the opposite behavior', 'Ignore it'], correct: 1 },
                { q: 'According to the talk, cravings tend to:', options: ['Last forever', 'Rise, peak, and pass like a wave', 'Only happen once a day', 'Disappear instantly'], correct: 1 },
            ] },
        { id: 'l1e4', title: 'Set your daily habit checklist', type: 'Setup', interaction: 'reflect',
            detail: 'List 3 small daily habits you want to build to support your recovery.',
            placeholder: '1. \n2. \n3. ' },
        { id: 'l1e5', title: 'Write your "why"', type: 'Reflect', interaction: 'reflect',
            detail: 'One paragraph on why recovery matters to you.',
            placeholder: 'I want to recover because...' },
    ]
}, {
    id: 2, range: '4-7', title: 'Addiction-Specific Tracks', icon: 'motion-gradient-3',
    desc: 'Pornography, alcohol, smoking, and social media recovery programs',
    tags: ['Pornography', 'Alcohol', 'Smoking', 'Social Media'],
    exercises: [
        { id: 'l2e1', title: 'Map a trigger → thought → behavior chain', type: 'Reflect', interaction: 'reflect',
            detail: 'Pick one recent urge. Write the trigger, the thought it caused, and the behavior that followed.',
            placeholder: 'Trigger: ...\nThought: ...\nBehavior: ...' },
        { id: 'l2e2', title: 'Watch: How to surf the urge', type: 'Video', interaction: 'video',
            detail: 'A practical technique for riding out a craving without acting on it.',
            videoId: 'd_LhnyK0u5c',
            questions: [
                { q: 'What does "urge surfing" mean?', options: ['Riding out the urge like a wave', 'Avoiding every trigger forever', 'Replacing the urge', 'Talking yourself out of urges'], correct: 0 },
                { q: "What happens to an urge if you don't act on it?", options: ['It grows forever', 'It eventually peaks and fades', 'It stays the same', 'It turns into a habit'], correct: 1 },
            ] },
        { id: 'l2e3', title: 'Build your replacement activity list', type: 'Reflect', interaction: 'reflect',
            detail: 'List 5 things you can do instead the moment an urge hits.',
            placeholder: '1. \n2. \n3. \n4. \n5. ' },
        { id: 'l2e4', title: 'Practice the DISARM method', type: 'Reflect', interaction: 'reflect',
            detail: 'Write one destructive thought your "addiction voice" tells you, then a truthful counter-statement.',
            placeholder: 'Destructive thought: ...\nCounter-statement: ...' },
        { id: 'l2e5', title: 'Do an environment audit', type: 'Reflect', interaction: 'reflect',
            detail: 'What can you remove, block, or change in your environment?',
            placeholder: 'I will remove or block...' },
        { id: 'l2e6', title: 'Log 7 clean days', type: 'Journal', interaction: 'journal', target: 7,
            detail: 'Tap "Log today" once a day to track a full week without relapse.' },
    ]
}, {
    id: 3, range: '8-9', title: 'Education & Knowledge Hub', icon: 'motion-gradient-4',
    desc: 'Expert content, testimonies, and behavioral science education',
    exercises: [
        { id: 'l3e1', title: 'Watch: Your brain can still change', type: 'Video', interaction: 'video',
            detail: 'Dr. Lara Boyd (TEDx) on the neuroscience of how repeated behavior rewires the brain.',
            videoId: 'LNHBMFCzznE',
            questions: [
                { q: 'According to Dr. Boyd, can the adult brain still change?', options: ["No, it's fixed", 'Yes, stays plastic throughout life', 'Only under anesthesia', 'Only before age 25'], correct: 1 },
                { q: 'What is required to actually change your brain?', options: ['Just wanting it', 'Repeated practice over time', 'One powerful experience', 'Medication only'], correct: 1 },
            ] },
        { id: 'l3e2', title: 'Watch: A personal story of addiction', type: 'Video', interaction: 'video',
            detail: "Johann Hari's TED talk on what research into addiction actually found.",
            videoId: 'PY9DcIMGxMs',
            questions: [
                { q: 'According to Hari, what is the opposite of addiction?', options: ['Willpower', 'Connection', 'Punishment', 'Money'], correct: 1 },
                { q: 'What did the "Rat Park" experiment suggest?', options: ['Isolated environments increase use, connected ones reduce it', 'Rats always prefer drugs', 'Environment has no effect', 'Only humans are affected'], correct: 0 },
            ] },
        { id: 'l3e3', title: 'Complete the ABC worksheet', type: 'Reflect', interaction: 'reflect',
            detail: 'Activating event, Belief, Consequence — spotting beliefs that fuel urges.',
            placeholder: 'Activating event: ...\nBelief: ...\nConsequence: ...' },
        { id: 'l3e4', title: 'Write your relapse-prevention plan', type: 'Reflect', interaction: 'reflect',
            detail: 'Your warning signs, your first 3 coping steps, and who you will contact.',
            placeholder: 'Warning signs: ...\nMy first steps: ...\nWho I will contact: ...' },
    ]
}, {
    id: 4, range: '10', title: 'One-on-One Mentorship', icon: 'motion-gradient-2',
    desc: 'Live sessions with verified recovery mentors and personalized plans',
    exercises: [
        { id: 'l4e1', title: 'Share your story with a mentor', type: 'Reflect', interaction: 'reflect',
            detail: 'A short intake so a mentor can prepare a plan around you.',
            placeholder: 'A bit about my journey and what I need help with...' },
        { id: 'l4e2', title: 'Book your first 1:1 session', type: 'Action', interaction: 'action',
            detail: 'Head to the Mentors tab and schedule time with a verified recovery mentor.',
            actionView: 'mentors', actionLabel: 'Go to Mentors' },
        { id: 'l4e3', title: 'Set 3 long-term recovery goals', type: 'Reflect', interaction: 'reflect',
            detail: 'What does lasting recovery look like for you a year from now?',
            placeholder: '1. \n2. \n3. ' },
    ]
}];

export const communityPreview = [
    { name: 'Chidera O.', initial: 'C', levelId: 1, status: 'On Level 1' },
    { name: 'Emeka U.', initial: 'E', levelId: 2, status: 'On Level 2' },
    { name: 'Ifeoma A.', initial: 'I', levelId: 2, status: 'On Level 2' },
    { name: 'Tobi K.', initial: 'T', levelId: 3, status: 'Completed Level 3' },
];
