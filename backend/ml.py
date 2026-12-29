import sqlite3

from sklearn.feature_extraction import DictVectorizer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline

DB = "focus.db"
MOODS = {
    "Stressed": ["i am stressed", "worried about my exam", "so anxious and nervous",
                 "too much pressure", "deadline is tomorrow", "feeling tense and scared"],
    "Tired": ["i am tired", "feeling sleepy", "so exhausted", "no energy left",
              "i feel drained", "did not sleep well"],
    "Sad": ["i am sad", "feeling low", "i am upset", "i feel lonely",
            "i am not happy", "had a bad day"],
    "Happy": ["i am happy", "feeling great", "so excited", "had a good day",
              "i feel awesome", "full of energy"],
}

mood_model = make_pipeline(TfidfVectorizer(ngram_range=(1, 2)), LogisticRegression(C=10))
mood_model.fit([t for v in MOODS.values() for t in v],
               [m for m, v in MOODS.items() for _ in v])


def detect_mood(text):
    return str(mood_model.predict([text])[0])


def connect():
    con = sqlite3.connect(DB)
    con.execute("CREATE TABLE IF NOT EXISTS feedback "
                "(artist TEXT, genre TEXT, task TEXT, mood TEXT, liked INTEGER)")
    return con


def features(song, task, mood):
    return {"artist": song["artist"], "genre_task": f'{song["genre"]}|{task}',
            "genre_mood": f'{song["genre"]}|{mood}'}


def add_feedback(song, task, mood, liked):
    con = connect()
    with con:
        con.execute("INSERT INTO feedback VALUES (?,?,?,?,?)",
                    (song["artist"], song["genre"], task, mood, int(liked)))
    con.close()


def rank(songs, task, mood):
    """Sort songs by the predicted chance that they help you focus."""
    con = connect()
    rows = con.execute("SELECT * FROM feedback").fetchall()
    con.close()
    labels = [r[4] for r in rows]
    if not songs or len(rows) < 6 or len(set(labels)) < 2:
        return songs
    past = [features({"artist": r[0], "genre": r[1]}, r[2], r[3]) for r in rows]
    model = make_pipeline(DictVectorizer(), LogisticRegression())
    model.fit(past, labels)
    scores = model.predict_proba([features(s, task, mood) for s in songs])[:, 1]
    for song, score in zip(songs, scores):
        song["match"] = round(float(score) * 100)
    return sorted(songs, key=lambda s: s["match"], reverse=True)
