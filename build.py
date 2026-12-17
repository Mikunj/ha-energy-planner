"""Build custom_components/energy_planner/frontend/energy-planner.js from src/ (editor.js + planner.js + editor.css)."""
import pathlib
root = pathlib.Path(__file__).parent
css = (root / "src" / "editor.css").read_text()
shell = (root / "src" / "planner.js").read_text()
editor = (root / "src" / "editor.js").read_text()
assert "__CSS__" in shell
out = shell.replace("__CSS__", css) + "\n" + editor
(root / "custom_components/energy_planner/frontend/energy-planner.js").write_text(out)
print("built", len(out), "bytes")
