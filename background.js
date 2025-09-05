chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "explain-sentence",
    title: "Explain Selected Sentence",
    contexts: ["selection"]
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "explain-sentence" && info.selectionText) {
    const sentence = info.selectionText.trim();
    await chrome.storage.local.set({ selectedSentence: sentence, selectedWords: [] });
    if (tab?.id) {
      chrome.tabs.sendMessage(tab.id, { type: "SHOW_OVERLAY", sentence });
    }
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type !== "GENERATE") return;
  (async () => {
    try {
      const store = await chrome.storage.sync.get("geminiApiKey");
      const apiKey = store.geminiApiKey;
      if (!apiKey) throw new Error("Gemini API key not set. Open extension options to add it.");

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: message.prompt }] }],
          }),
        }
      );

      if (!response.ok) throw new Error(`Gemini API error ${response.status}`);

      const data = await response.json();
      const output = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      sendResponse({ success: true, output });
    } catch (err) {
      sendResponse({ success: false, error: String(err.message || err) });
    }
  })();
  return true;
});
