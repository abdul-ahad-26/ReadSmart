let overlay, sentence = "", selected = new Set();

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "SHOW_OVERLAY") {
    sentence = msg.sentence;
    createOverlay(sentence);
  }
});

function createOverlay(sentence) {
  if (overlay) overlay.remove();

  overlay = document.createElement("div");
  overlay.id = "customOverlay";
  overlay.innerHTML = `
    <div class="overlay-header">
      <span>Selected Sentence</span>
      <button id="closeOverlay">✕</button>
    </div>
    <div class="overlay-body">
      <p class="selected-sentence">${sentence}</p>
      <h4>Uncommon Words</h4>
      <div id="wordContainer"></div>
      <p class="selected-word-display">Selected: <span id="selectedWords"></span></p>
      <button id="explainBtn">Explain</button>
      <div id="result" class="result-area"></div>
    </div>
  `;
  document.body.appendChild(overlay);
  makeDraggable(overlay);
  populateWords(sentence);

  document.getElementById("closeOverlay").onclick = () => overlay.remove();
}

function populateWords(sentence) {
  const container = document.getElementById("wordContainer");
  const cleanedWords = sentence
    .replace(/[.,!?;:"'“”‘’]/g, "")
    .split(/\s+/)
    .filter(w => w.length > 2 && ![
      "this", "that", "the", "is", "are", "am", "and", "or", "but",
      "of", "to", "in", "on", "at", "a", "an", "you", "we", "they",
      "it", "as", "for", "by", "with", "be", "was", "were", "from"
    ].includes(w.toLowerCase()));

  selected.clear();
  container.innerHTML = "";
  cleanedWords.forEach(word => {
    const pill = document.createElement("span");
    pill.className = "word-pill";
    pill.textContent = word;
    pill.onclick = () => toggleWord(word, pill);
    container.appendChild(pill);
  });
}

function toggleWord(word, pill) {
  if (selected.has(word)) {
    selected.delete(word);
    pill.classList.remove("selected");
  } else {
    selected.add(word);
    pill.classList.add("selected");
  }
  document.getElementById("selectedWords").textContent = Array.from(selected).join(" ");
}

document.addEventListener("click", async (e) => {
  if (e.target?.id === "explainBtn") {
    if (selected.size === 0) {
      alert("Select at least one word/phrase.");
      return;
    }
    const phrase = Array.from(selected).join(" ");
const prompt = `
Return ONLY valid JSON (no extra text, no comments, no markdown).

Format:
{
  "word_meaning": "short meaning of words",
  "sentence_meaning": "short meaning of full sentence"
}

Sentence: "${sentence}"
Words: ${phrase}
`;

    const resultDiv = document.getElementById("result");
    resultDiv.innerHTML = "<p>Loading...</p>";
    chrome.runtime.sendMessage({ type: "GENERATE", prompt }, (res) => {
      if (res.success) {
        try {
          // Extract first JSON-like block using regex
          const match = res.output.match(/\{[\s\S]*\}/);
          if (!match) throw new Error("No JSON found");

          const json = JSON.parse(match[0]);
          resultDiv.innerHTML = `
    <div class="result-card word-card">
      <h4>Word Meaning</h4>
      <p>${json.word_meaning}</p>
    </div>
    <div class="result-card sentence-card">
      <h4>Sentence Meaning</h4>
      <p>${json.sentence_meaning}</p>
    </div>
  `;
          resultDiv.scrollIntoView({ behavior: "smooth", block: "end" });
        } catch (e) {
          resultDiv.innerHTML = `<p>⚠ Could not parse AI response: ${e.message}</p><pre>${res.output}</pre>`;
        }

      } else {
        resultDiv.textContent = "Error: " + res.error;
      }
    });
  }
});

function makeDraggable(el) {
  let offsetX = 0, offsetY = 0, isDown = false;
  el.querySelector(".overlay-header").addEventListener("mousedown", (e) => {
    isDown = true;
    offsetX = e.clientX - el.offsetLeft;
    offsetY = e.clientY - el.offsetTop;
    el.style.cursor = "grabbing";
  });
  document.addEventListener("mouseup", () => isDown = false);
  document.addEventListener("mousemove", (e) => {
    if (isDown) {
      el.style.left = (e.clientX - offsetX) + "px";
      el.style.top = (e.clientY - offsetY) + "px";
    }
  });
}
