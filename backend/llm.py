"""Talks to a free local LLM through Ollama."""
import json
from urllib.request import Request, urlopen

MODEL = "llama3.2"
MOODS = ["Stressed", "Tired", "Sad", "Happy"]


def ask_dj(text, task, language):
    prompt = (
        f"A student says: {text!r}. They are {task} and like {language} songs. "
        'Reply in JSON with keys "mood" (one of Stressed, Tired, Sad, Happy), '
        '"search" (1 or 2 words describing a music style) and '
        '"note" (one short encouraging sentence).'
    )
    body = json.dumps({"model": MODEL, "prompt": prompt, "stream": False, "format": "json"})
    request = Request("http://localhost:11434/api/generate", body.encode(),
                      {"Content-Type": "application/json"})
    try:
        with urlopen(request, timeout=40) as response:
            data = json.loads(json.load(response)["response"])
        if data.get("mood") not in MOODS:
            return None
        return {"mood": data["mood"], "search": str(data["search"])[:30],
                "note": str(data["note"])[:200]}
    except (OSError, ValueError, KeyError, AttributeError):
        return None  # Ollama is not running or gave a bad answer
