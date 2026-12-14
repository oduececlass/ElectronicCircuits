// Expose the same formatted engineering value that is shown next to each slider.
for (const slider of document.querySelectorAll('input[type="range"][data-range-output]')) {
  const output = document.getElementById(slider.dataset.rangeOutput);
  if (!output) continue;
  const sync = () => slider.setAttribute('aria-valuetext', output.textContent.trim());
  new MutationObserver(sync).observe(output, {childList:true, characterData:true, subtree:true});
  sync();
}
