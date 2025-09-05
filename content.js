const STOP_WORDS = [
  "i","am","is","are","the","a","an","this","that","of","to","in","on","and","or","for","with","at","by","as","about"
];

// ✅ Remove punctuation, emojis, and extra symbols
function cleanWord(word) {
  return word.replace(/[.,!?;:'"()[\]{}<>@#$%^&*_+=~`|\\/-]/g, "")
             .replace(/\p{Emoji}/gu, "") // removes emojis
             .trim();
}

function getUncommonWords(sentence) {
  return sentence
    .split(/\s+/)
    .map(cleanWord)
    .filter(w => w && !STOP_WORDS.includes(w.toLowerCase()));
}

function createOverlay(sentence) {
  const overlay = document.createElement("div");
  overlay.id = "gemini-overlay";
  overlay.innerHTML = `
    <div class="overlay-box">
      <h3>Selected Sentence</h3>
      <p class="sentence">${sentence}</p>

      <h4>Uncommon Words</h4>
      <div class="pills"></div>

      <div id="selectedPreview"><strong>Selected:</strong> <span id="previewText">None</span></div>

      <button id="explainBtn">Explain</button>
      <div id="result"></div>
    </div>
  `;
  document.body.appendChild(overlay);

  const pillsContainer = overlay.querySelector(".pills");
  const words = getUncommonWords(sentence);
  const selected = new Set();
  const previewText = overlay.querySelector("#previewText");

  function updatePreview() {
    previewText.textContent = selected.size > 0
      ? Array.from(selected).join(" ")
      : "None";
  }

  words.forEach(word => {
    const pill = document.createElement("span");
    pill.className = "pill";
    pill.textContent = word;
    pill.onclick = () => {
      if (selected.has(word)) {
        selected.delete(word);
        pill.classList.remove("selected");
      } else {
        selected.add(word);
        pill.classList.add("selected");
      }
      updatePreview();
    };
    pillsContainer.appendChild(pill);
  });

  overlay.querySelector("#explainBtn").onclick = async () => {
    if (selected.size === 0) {
      alert("Please select at least one word/phrase.");
      return;
    }
    const phrase = Array.from(selected).join(" ");
    const prompt = `Explain the meaning of these words/phrases in the context of this sentence.
1. Provide each word/phrase meaning in one line.
2. Then provide the meaning of the whole sentence, using those words naturally.
Sentence: "${sentence}"
Words: ${phrase}`;

    overlay.querySelector("#result").textContent = "Loading...";

    chrome.runtime.sendMessage({ type: "GENERATE", prompt }, (res) => {
      if (res.success) {
        overlay.querySelector("#result").textContent = res.output;
      } else {
        overlay.querySelector("#result").textContent = "Error: " + res.error;
      }
    });
  };
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "SHOW_OVERLAY") {
    document.querySelector("#gemini-overlay")?.remove();
    createOverlay(msg.sentence);
  }
});
