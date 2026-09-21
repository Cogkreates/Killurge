# Killurge Production Setup

## 1. Frontend
Simply open `index.html` in a browser, or serve it via a local server (e.g., VS Code Live Server).

## 2. Backend (SECURITY FIX)
To protect your Gemini API key, you MUST run the backend proxy.
1. Install Node.js if you haven't.
2. Open your terminal in this folder and run:
```bash
   npm init -y
   npm install express cors dotenv
```
3. Create a file named `.env` in this folder and add your key:
```env
   GEMINI_API_KEY=your_actual_gemini_api_key_here
   PORT=3000
```
4. Start the server:
```bash
   node server.js
```

## 3. The Somatic SOS Feature
Click the floating ❤️ button at the bottom right. The screen will turn black, a circle will pulse, and your phone will vibrate in a 4-second rhythm (Box Breathing). This requires **zero cognitive load** and actively regulates the nervous system without triggering cue reactivity.
