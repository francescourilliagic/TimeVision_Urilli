"""Build the isolated HR module and scope its components to the native workspace."""
from pathlib import Path

root = Path(__file__).resolve().parents[1]
src = root / "src/personale"
scripts = [
    "timevision-bridge", "app", "people-data", "people", "operations", "chargeability",
    "suite/catalog", "suite/core", "suite/people-flows", "suite/finance-flows",
    "suite/admin-flows", "suite/special", "suite/fixtures", "suite/organizzazione", "suite/catalogo-posizioni", "suite/journeys-documents", "suite/crescita", "suite/ui", "suite/project-growth", "navigation", "suite/demo-december", "suite/business-units", "integration",
]
parts = [f"// {name}\n" + (src / f"{name}.js").read_text() for name in scripts]
(root / "dist/people-workspace.js").write_text("(() => {\n" + "\n".join(parts) + "\n})();\n")
styles = [(src / name).read_text() for name in ("style.css", "portal.css", "suite/suite.css")]
(root / "dist/people-workspace.css").write_text("@scope (.tv-hr) {\n" + "\n".join(styles) + "\n}\n")

# Shared geometry also applies to the native TimeVision registers.
(root / "dist/layout-system.css").write_text((src / "layout-system.css").read_text())
