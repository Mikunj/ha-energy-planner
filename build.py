"""Build custom_components/energy_planner/frontend/energy-planner.js from src/."""
import pathlib, re
root = pathlib.Path(__file__).parent
css = (root / "src" / "panel.css").read_text()
js = (root / "src" / "planner.js").read_text()
assert "__CSS__" in js
out = js.replace("__CSS__", css)
(root / "custom_components/energy_planner/frontend/energy-planner.js").write_text(out)
print("built", len(out), "bytes")
