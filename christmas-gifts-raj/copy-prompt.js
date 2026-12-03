// Copy button for the better prompt (bottom of the original page)
(function () {
  const btn = document.getElementById("copyPrompt"), ta = document.getElementById("betterPrompt"), msg = document.getElementById("promptMsg");
  if (!btn) return;
  btn.addEventListener("click", async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(ta.value); ok = true; } catch (e) {
      try { ta.focus(); ta.select(); ok = document.execCommand("copy"); } catch (e2) {}
    }
    msg.textContent = ok ? "✓ Copied! Paste it into any AI app." : "Press and hold the words above, then choose Copy.";
  });
})();
