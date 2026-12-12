// Blockhaven server status. Data: GET /api/info (refreshed by Weblet).
// off = "true" means the owner's mega switch is off; no data at all means unreachable.
function render() {
  const off = widget.getData("off");
  const players = widget.getData("players");
  const worlds = parseInt(widget.getData("worlds"), 10);
  const max = parseInt(widget.getData("maxWorlds"), 10);
  let label, color;
  if (off === "false") { label = "ONLINE"; color = "#FFA6E3A1"; }
  else if (off === "true") { label = "SWITCHED OFF"; color = "#FFF9E2AF"; }
  else { label = "UNREACHABLE"; color = "#FFF38BA8"; }
  widget.setText("name", widget.getData("name"));
  widget.setText("state", "\u25CF " + label);
  widget.setColor("state", color);
  widget.setColor("bar", color);
  widget.setText("players", players + (players === "1" ? " player" : " players"));
  if (!isNaN(worlds) && !isNaN(max) && max > 0) {
    widget.setText("worlds", worlds + " / " + max + " worlds");
    widget.setValue("bar", Math.min(100, worlds / max * 100));
  } else {
    widget.setText("worlds", "worlds: -");
    widget.setValue("bar", 0);
  }
  widget.setText("ver", "v" + widget.getData("cv"));
}
function onData(vars) { render(); }
render();
