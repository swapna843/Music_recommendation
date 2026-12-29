const $ = id => document.getElementById(id);
const player = $("player");
let songs = [], queueSongs = [], index = 0, mood = "", task = "";
let sessionMinutes = 25, timerSeconds = 1500, timerId = null;
let shuffleEnabled = false, repeatEnabled = false, showingSaved = false;
let savedSongs = JSON.parse(localStorage.getItem("focusflow-favorites") || "[]");

const taskTips = {
  coding: "Steady beats for long coding sessions.",
  reading: "Gentle rhythms that keep your reading flow.",
  revising: "Focused tracks for memorizing and review.",
  writing: "A calm soundtrack for clear ideas.",
  designing: "Creative energy with a peaceful edge.",
  studying: "Balanced sound for deep study sessions.",
  planning: "Light energy to organize your next move.",
  brainstorming: "Fresh, upbeat sound for new ideas.",
  meeting: "Soft background energy for calls and collaboration.",
  other: "A flexible mix tuned to your current task."
};

async function post(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

function updateQueue() {
  const source = showingSaved ? savedSongs : queueSongs;
  $("queue-count").textContent = `${source.length} ${source.length === 1 ? "track" : "tracks"}`;
  $("saved-count").textContent = savedSongs.length;
  $("saved-toggle").setAttribute("aria-pressed", String(showingSaved));
  if (!source.length) {
    const empty = document.createElement("li");
    empty.className = "empty-queue";
    empty.textContent = showingSaved ? "Save a track with the ♡ button." : "Your personalized tracks will appear here.";
    $("queue").replaceChildren(empty);
    return;
  }
  $("queue").replaceChildren(...source.map((song, i) => {
    const li = document.createElement("li");
    li.dataset.number = String(i + 1).padStart(2, "0");
    const title = document.createElement("span");
    title.textContent = `${song.title} — ${song.artist}`;
    li.append(title);
    if (song.match !== undefined) {
      const match = document.createElement("small");
      match.textContent = `${song.match}% match`;
      li.append(match);
      li.setAttribute("aria-label", `${song.title} by ${song.artist}, ${song.match}% match`);
    }
    li.onclick = () => play(i);
    return li;
  }));
}

function updatePlayButton() {
  const isPlaying = !player.paused;
  $("play-toggle").textContent = isPlaying ? "Ⅱ" : "▶";
  $("play-toggle").setAttribute("aria-label", isPlaying ? "Pause" : "Play");
}

function play(i) {
  const source = showingSaved ? savedSongs : queueSongs;
  if (!source[i]) {
    $("note").textContent = "Mix finished. Make a new one.";
    return;
  }
  index = i;
  const song = source[i];
  $("title").textContent = song.title;
  $("track-detail").textContent = `${song.artist}${song.match !== undefined ? ` · ${song.match}% match` : ""}`;
  $("art").src = song.art.replace("100x100", "300x300");
  $("art").alt = `${song.title} album artwork`;
  $("store").href = song.link;
  $("store").hidden = false;
  $("like").innerHTML = "<span>♡</span> Helps me focus";
  const isSaved = savedSongs.some(item => item.url === song.url);
  $("favorite").setAttribute("aria-pressed", String(isSaved));
  $("favorite").textContent = isSaved ? "♥ Saved" : "♡ Save";
  player.src = song.url;
  player.play().catch(() => $("note").textContent = "Press play to begin.");

  document.querySelectorAll("#queue li").forEach((li, queueIndex) => {
    li.classList.toggle("active", queueIndex === i);
    li.setAttribute("aria-current", queueIndex === i ? "true" : "false");
  });
}

$("mix-form").onsubmit = async event => {
  event.preventDefault();
  const text = $("text").value.trim();
  if (!text) {
    $("note").textContent = "Tell your DJ how you feel first.";
    $("text").focus();
    return;
  }

  $("go").disabled = true;
  $("go").querySelector("span").textContent = "Tuning your mix...";
  $("note").textContent = "Your DJ is finding the right frequency...";

  try {
    task = $("task").value;
    const data = await post("/api/playlist", {
      text,
      task,
      language: $("language").value
    });
    ({ songs, mood } = data);
    queueSongs = songs;
    showingSaved = false;
    document.body.dataset.mood = mood;
    $("mood-badge").textContent = mood;
    $("note").textContent = `${data.note} · ${data.source}`;
    updateQueue();
    play(0);
  } catch (err) {
    $("note").textContent = err.message;
  } finally {
    $("go").disabled = false;
    $("go").querySelector("span").textContent = "Make my mix";
  }
};

function feedback(liked) {
  const source = showingSaved ? savedSongs : queueSongs;
  if (!source[index]) return;
  post("/api/feedback", { song: source[index], task, mood, liked })
    .catch(() => $("note").textContent = "Could not save your rating.");
}

$("like").onclick = () => {
  feedback(true);
  $("like").innerHTML = "<span>♥</span> Added to your flow";
};
$("skip").onclick = () => {
  feedback(false);
  const source = showingSaved ? savedSongs : queueSongs;
  play(shuffleEnabled ? Math.floor(Math.random() * source.length) : index + 1);
};
$("prev").onclick = () => play(Math.max(0, index - 1));
$("play-toggle").onclick = () => {
  if (player.paused) player.play().catch(() => $("note").textContent = "Press play to begin.");
  else player.pause();
};

document.querySelectorAll(".quick-moods button").forEach(button => {
  button.onclick = () => {
    $("text").value = button.dataset.prompt;
    $("text").focus();
  };
});

function setTask(value) {
  $("task").value = value;
  $("task-tip").textContent = taskTips[value];
  document.querySelectorAll(".task-presets button").forEach(button => {
    button.classList.toggle("active", button.dataset.task === value);
  });
}

$("task").onchange = () => setTask($("task").value);
document.querySelectorAll(".task-presets button").forEach(button => {
  button.onclick = () => setTask(button.dataset.task);
});

function updateTimer() {
  const minutes = String(Math.floor(timerSeconds / 60)).padStart(2, "0");
  const seconds = String(timerSeconds % 60).padStart(2, "0");
  $("timer-display").textContent = `${minutes}:${seconds}`;
  document.title = timerId ? `${minutes}:${seconds} · FocusFlow` : "FocusFlow — Music tuned to your mind";
}

function stopTimer() {
  clearInterval(timerId);
  timerId = null;
  $("timer-toggle").textContent = "Start";
  $("timer-toggle").setAttribute("aria-label", "Start focus timer");
  updateTimer();
}

function resetTimer() {
  stopTimer();
  timerSeconds = sessionMinutes * 60;
  updateTimer();
}

$("timer-toggle").onclick = () => {
  if (timerId) {
    stopTimer();
    return;
  }
  timerId = setInterval(() => {
    timerSeconds -= 1;
    if (timerSeconds <= 0) {
      stopTimer();
      timerSeconds = 0;
      updateTimer();
      $("note").textContent = "Focus session complete. Take a well-earned break!";
      return;
    }
    updateTimer();
  }, 1000);
  $("timer-toggle").textContent = "Pause";
  $("timer-toggle").setAttribute("aria-label", "Pause focus timer");
};
$("timer-reset").onclick = resetTimer;

document.querySelectorAll(".session-options button").forEach(button => {
  button.onclick = () => {
    sessionMinutes = Number(button.dataset.duration);
    resetTimer();
    document.querySelectorAll(".session-options button").forEach(option => {
      option.classList.toggle("active", option === button);
    });
    $("note").textContent = `${sessionMinutes}-minute focus session selected.`;
  };
});

$("shuffle").onclick = () => {
  shuffleEnabled = !shuffleEnabled;
  $("shuffle").setAttribute("aria-pressed", String(shuffleEnabled));
  $("note").textContent = shuffleEnabled ? "Shuffle is on." : "Shuffle is off.";
};
$("repeat").onclick = () => {
  repeatEnabled = !repeatEnabled;
  $("repeat").setAttribute("aria-pressed", String(repeatEnabled));
  $("note").textContent = repeatEnabled ? "Current song will repeat." : "Repeat is off.";
};

function saveFavorite() {
  const source = showingSaved ? savedSongs : queueSongs;
  const song = source[index];
  if (!song) return;
  const exists = savedSongs.some(item => item.url === song.url);
  if (exists) {
    savedSongs = savedSongs.filter(item => item.url !== song.url);
  } else {
    savedSongs.push(song);
  }
  localStorage.setItem("focusflow-favorites", JSON.stringify(savedSongs));
  $("favorite").setAttribute("aria-pressed", String(!exists));
  $("favorite").textContent = exists ? "♡ Save" : "♥ Saved";
  updateQueue();
}
$("favorite").onclick = saveFavorite;
$("saved-toggle").onclick = () => {
  showingSaved = !showingSaved;
  index = 0;
  updateQueue();
  if (showingSaved && savedSongs.length) play(0);
  else if (!showingSaved && queueSongs.length) play(0);
};

$("theme-toggle").onclick = () => {
  const isLight = document.body.dataset.theme === "light";
  document.body.dataset.theme = isLight ? "dark" : "light";
  $("theme-toggle").querySelector("span").textContent = isLight ? "☼" : "☾";
  $("theme-toggle").setAttribute("aria-label", isLight ? "Switch to light theme" : "Switch to dark theme");
  localStorage.setItem("focusflow-theme", isLight ? "dark" : "light");
};

const savedTheme = localStorage.getItem("focusflow-theme");
if (savedTheme === "light") $("theme-toggle").click();

player.onplay = () => {
  $("record").classList.add("spin");
  updatePlayButton();
};
player.onpause = () => {
  $("record").classList.remove("spin");
  updatePlayButton();
};
player.onended = () => {
  const source = showingSaved ? savedSongs : queueSongs;
  if (repeatEnabled) play(index);
  else play(shuffleEnabled ? Math.floor(Math.random() * source.length) : index + 1);
};

document.addEventListener("keydown", event => {
  if (event.target.matches("textarea, input, select")) return;
  if (event.code === "Space") {
    event.preventDefault();
    $("play-toggle").click();
  } else if (event.key.toLowerCase() === "n") {
    $("skip").click();
  } else if (event.key === "ArrowRight") {
    player.currentTime = Math.min(player.duration || 0, player.currentTime + 5);
  } else if (event.key === "ArrowLeft") {
    player.currentTime = Math.max(0, player.currentTime - 5);
  }
});

updateTimer();
updateQueue();
