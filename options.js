document.getElementById("saveKey").onclick = async () => {
  const key = document.getElementById("apiKey").value.trim();
  if (!key) return alert("Enter an API key");
  await chrome.storage.sync.set({ geminiApiKey: key });
  alert("API key saved!");
};
