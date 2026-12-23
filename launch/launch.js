const $ = (id) => document.getElementById(id);

// Sign-up. The server side is server/flags in the wordsworth repo (function wadsworth-signup).
const ENDPOINT = "https://bbpmaidnbxvbekzmyygt.supabase.co/functions/v1/wadsworth-signup";
const form = $("signup"), email = $("email"), problem = $("problem"), send = form.querySelector("button");
const sendLabel = send.textContent;
let busy = false;

function fail(text, field) {
  problem.textContent = text;
  if (field) {
    email.setAttribute("aria-invalid", "true");
    email.focus();
  }
}

email.addEventListener("input", () => {
  email.removeAttribute("aria-invalid");
  problem.textContent = "";
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy) return;
  const address = email.value.trim();
  problem.textContent = "";
  if (!address) return fail("Type your email first.", true);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(address)) return fail("That email looks off. Check it and try again.", true);

  busy = true;
  send.setAttribute("aria-disabled", "true");
  const slow = setTimeout(() => { send.textContent = "Adding you…"; }, 300);
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: address }),
      signal: AbortSignal.timeout(15000),
    });
    if (res.ok) {
      $("who").textContent = address;
      form.hidden = true;
      $("done").hidden = false;
      $("done").focus({ preventScroll: true });
    } else if (res.status === 400) {
      fail("That email looks off. Check it and try again.", true);
    } else if (res.status === 429) {
      fail("Too many sign-ups from here today. Try again tomorrow.");
    } else {
      fail("That didn’t go through on our side. Try again in a minute.");
    }
  } catch {
    fail("Couldn’t connect. Check your internet and try again.");
  } finally {
    clearTimeout(slow);
    busy = false;
    send.removeAttribute("aria-disabled");
    send.textContent = sendLabel;
  }
});

// The sample. Each phrase carries the seconds it starts and ends in zoey.m4a, measured from the pauses. Words inside a
// phrase are spread by length, the way the app estimates them. Phrases with the same sentence number light up together.
const PHRASES = [
  [0, 0, 3.06, "Then he tore the mask from his face and hurled it upon the ground."],
  [1, 4.03, 4.55, "“You are right,”"],
  [1, 4.9, 5.38, "he cried;"],
  [1, 5.76, 6.35, "“I am the King."],
  [2, 7.35, 8.75, "Why should I attempt to conceal it?”"],
  [3, 9.77, 10.69, "“Why, indeed?”"],
  [3, 11.16, 12.11, "murmured Holmes."],
];
const audio = $("audio"), play = $("play"), demo = play.closest(".page");
const words = [];
for (const [sentence, start, end, phrase] of PHRASES) {
  const parts = phrase.split(" ");
  const total = parts.reduce((n, w) => n + w.length + 1, 0);
  let at = start;
  for (const part of parts) {
    const span = document.createElement("span");
    span.textContent = part;
    $("text").append(span, " ");
    words.push({ span, sentence, at });
    at += (end - start) * (part.length + 1) / total;
  }
}

let frame = 0;
function paint() {
  let now = 0;
  while (now + 1 < words.length && words[now + 1].at <= audio.currentTime) now++;
  words.forEach((w, i) => {
    w.span.classList.toggle("now", w.sentence === words[now].sentence);
    w.span.classList.toggle("word", i === now);
  });
  frame = requestAnimationFrame(paint);
}
function show(playing) {
  cancelAnimationFrame(frame);
  demo.classList.toggle("playing", playing);
  play.setAttribute("aria-label", playing ? "Pause the sample" : "Play the sample");
  if (playing) paint();
  else for (const w of words) w.span.classList.remove("now", "word");
}
play.addEventListener("click", () => {
  if (audio.paused) audio.play().catch(() => show(false));
  else audio.pause();
});
audio.addEventListener("play", () => show(true));
audio.addEventListener("pause", () => show(false));
audio.addEventListener("ended", () => { audio.currentTime = 0; show(false); });
