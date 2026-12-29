# 🎧 FocusFlow

**Your mood. Your language. Your perfect flow.**

FocusFlow is an AI-powered focus radio. You tell it how you feel and what you are working on, and it builds a music mix to match.

## Main Aim

To help students and working people concentrate by choosing music that suits their mood, task and language.

## How It Works

1. Type what is on your mind, or pick **Calm me**, **Wake me up** or **Find focus**.
2. Choose your task, sound language and session length (25, 50 or 90 minutes).
3. Click **Make my mix**.
4. The app detects your mood (for example, *Stressed*) and builds a track queue.
5. Listen while the focus timer helps you work.

## Features

- Mood detection from your own words
- Task options such as Coding, Reading, Writing and Studying
- 19 languages, including English, Hindi, Odia and Bengali
- Player with shuffle, repeat and save
- Focus timer
- Colour theme that changes with the mood
- Keyboard shortcuts: `Space` play, `N` next, arrow keys to seek

## Advantages

- Saves time spent searching for songs
- Music and focus timer on one screen
- Supports many Indian languages
- Simple, one-page design

## Screenshots

### Home Page
![Home dashboard](screenshots/dashboard.png)

### Generated Mix
![Generated mix](screenshots/output.png)

### Music Recommendations
![Focus queue](screenshots/queue.png)

### Full Queue and Footer
![Full queue and footer](screenshots/footer.png)

## Tools and Techniques

| Tool / Technique | Use |
|---|---|
| Python | Programming language |
| Flask | Backend web server |
| scikit-learn | Machine learning, for mood detection |
| HTML, CSS, JavaScript | User interface in the browser |
| SQLite | Local database (`focus.db`) |
| Ollama (llama3.2) | Optional local LLM |

## Project Structure

```
focusflow-ai/
├── backend/
│   ├── app.py                 # Flask application (entry point)
│   ├── llm.py                 # Optional LLM code
│   └── ml.py                  # Machine learning code
├── frontend/
│   ├── focusflow-scene.svg    # Graphic
│   ├── index.html             # Home page
│   ├── script.js              # Page behaviour
│   └── style.css              # Styling
├── screenshots/
│   ├── dashboard.png
│   ├── output.png
│   ├── queue.png
│   └── footer.png
├── .gitignore
├── README.md
└── requirements.txt
```

## Installation

```bash
pip install -r requirements.txt
cd backend
python app.py
```

Open http://127.0.0.1:5000

Optional LLM: install [Ollama](https://ollama.com), then run `ollama pull llama3.2`.
