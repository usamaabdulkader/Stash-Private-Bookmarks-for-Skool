// The line at the bottom of the window, with Undo.
(() => {
  const { $ } = Stash.dom;
  let undo = null, timer;

  function idle() { undo = null; $("undo").hidden = true; $("status").textContent = "Only on this computer"; }

  function say(text, onUndo = null) {
    clearTimeout(timer);
    undo = onUndo;
    $("status").textContent = text;
    $("undo").hidden = !undo;
    timer = setTimeout(idle, 6000);
  }

  $("undo").onclick = async () => { const run = undo; undo = null; if (run) { await run(); say("Restored"); } };
  idle();

  Stash.status = { say };
})();
