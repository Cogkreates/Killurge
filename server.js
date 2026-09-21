require('dotenv').config();
const express = require('express');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.post('/api/chat', async (req, res) => {
    try {
        const { message } = req.body;
        const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
        if (!GEMINI_API_KEY) return res.status(500).json({ error: 'API key not configured on server' });

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${GEMINI_API_KEY}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: `You are Killurge Coach, a compassionate addiction recovery AI. User says: "${message}". Respond in 2-3 sentences with empathy and actionable, somatic advice.` }] }],
                    generationConfig: { temperature: 0.7, maxOutputTokens: 150 }
                })
            }
        );
        const data = await response.json();
        const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "I'm here for you. Take a deep breath.";
        res.json({ reply });
    } catch (error) {
        console.error('Gemini API Error:', error);
        res.status(500).json({ error: 'Failed to get response' });
    }
});

app.listen(PORT, () => console.log(`Secure Killurge API proxy running on http://localhost:${PORT}`));

// Replace the prompt in server.js with this:
const systemPrompt = `You are a clinical crisis support AI trained in Dialectical Behavior Therapy (DBT) Distress Tolerance and Just-In-Time Adaptive Interventions (JITAI). 
The user is experiencing an acute urge or craving. 
RULES:
1. DO NOT ask open-ended questions that require high cognitive load.
2. DO NOT use the words "addiction", "relapse", or "failure" (to avoid cue reactivity).
3. IMMEDIATELY prescribe a somatic, physical action (e.g., "Hold an ice cube," "Splash cold water on your face," "Do 10 wall pushups").
4. Keep responses under 40 words. Use short, calming, directive sentences.
5. Remind them that urges are physiological waves that peak and pass in 15-20 minutes.
User says: "${message}"`;
