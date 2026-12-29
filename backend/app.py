import json
from functools import lru_cache
from urllib.parse import urlencode
from urllib.request import urlopen

from flask import Flask, jsonify, request

import ml
from llm import ask_dj

app = Flask(__name__, static_folder="../frontend", static_url_path="")
SEARCH = {"Stressed": "peaceful", "Tired": "dance", "Sad": "feel good", "Happy": "happy"}
ODIA_SONG = {
    "url": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/64/3d/f8/"
           "643df897-e5f6-b699-b46f-b272dcebf3d1/mzaf_5094450121290572138.plus.aac.p.m4a",
    "title": "Oda Lage (From \"Bou Buttu Bhuta\")",
    "artist": "Babushaan Mohanty, Subhashree Jena, Gaurav Anand & Abhishek Panigrahi",
    "genre": "Odia",
    "art": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/2b/70/b0/"
           "2b70b0ae-bf45-905e-8682-e0786fac5ac9/8909352597010.jpg/100x100bb.jpg",
    "link": "https://music.apple.com/in/album/oda-lage-from-bou-buttu-bhuta/"
            "1816053439?i=1816053653"
}


@lru_cache(maxsize=100)  # repeat searches do not call iTunes again
def itunes(term):
    query = urlencode({"term": term, "media": "music", "entity": "song",
                       "country": "IN", "limit": 40})
    with urlopen(f"https://itunes.apple.com/search?{query}", timeout=10) as response:
        results = json.load(response)["results"]
    return tuple(
        (r["previewUrl"], r["trackName"], r["artistName"], r.get("primaryGenreName", ""),
         r.get("artworkUrl100", ""), r.get("trackViewUrl", ""))
        for r in results if r.get("previewUrl"))


def songs_for(term):
    keys = ("url", "title", "artist", "genre", "art", "link")
    return [dict(zip(keys, row)) for row in itunes(term)]


@app.get("/")
def home():
    return app.send_static_file("index.html")


@app.post("/api/playlist")
def playlist():
    data = request.get_json()
    text, task, language = data["text"][:300], data["task"], data["language"]
    dj = ask_dj(text, task, language)
    if dj is None:
        mood = ml.detect_mood(text)
        dj = {"mood": mood, "search": SEARCH[mood],
              "note": f"You sound {mood.lower()}. Let's ease into {task}."}
        source = "ML model"
    else:
        source = "LLM"
    try:
        search_terms = (
            f'{language} {dj["search"]}',
            f"{language} songs",
            language
        )
        songs = []
        for term in search_terms:
            songs = songs_for(term)
            if songs:
                break
    except OSError:
        if language != "Odia":
            return jsonify(error="Could not reach iTunes. Check your internet."), 502
        songs = [ODIA_SONG.copy()]

    if language == "Odia":
        songs = [song for song in songs if song["url"] != ODIA_SONG["url"]]
        songs.insert(0, ODIA_SONG.copy())

    return jsonify(mood=dj["mood"], note=dj["note"], source=source,
                   songs=ml.rank(songs, task, dj["mood"])[:12])


@app.post("/api/feedback")
def feedback():
    d = request.get_json()
    ml.add_feedback(d["song"], d["task"], d["mood"], d["liked"])
    return jsonify(ok=True)


if __name__ == "__main__":
    app.run(port=5000)
