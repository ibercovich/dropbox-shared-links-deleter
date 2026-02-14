chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.url || !tab.url.includes("dropbox.com")) {
    console.log("Not a Dropbox page, ignoring.");
    return;
  }

  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ["content.js"],
  });
});
