#!/bin/sh

set -eu

PREVIEW_DIR="$HOME/src/openedx/identity-verification/preview"

SITE_DIR="$(tutor config printroot)/env/plugins/mfe/build/mfe/site"

cd "$PREVIEW_DIR"

echo "===== SYNC TUTOR SHELL ====="

mkdir -p src/i18n public

for source_file in \
    customApp.tsx \
    utils.ts \
    env.config.all.jsx
do
    cp "$SITE_DIR/src/$source_file" \
       "src/$source_file"
done

cp -R "$SITE_DIR/src/i18n/." src/i18n/

cp "$SITE_DIR/public/index.html" public/index.html

echo "===== SYNC TUTOR BRAND AND COMPATIBILITY ====="

python3 - "$SITE_DIR/package.json" <<'PY'
import json
import sys
from pathlib import Path

official = json.loads(
    Path(sys.argv[1]).read_text()
)

package_file = Path("package.json")
package = json.loads(package_file.read_text())

dependencies = package.setdefault("dependencies", {})

for name in [
    "@edx/brand",
    "@openedx/frontend-base-compat",
    "@edx/frontend-platform",
    "@openedx/frontend-plugin-framework",
]:
    dependencies[name] = official["dependencies"][name]

package_file.write_text(
    json.dumps(package, indent=2) + "\n"
)

print("Shared shell dependencies updated")
PY

echo "===== SHELL SYNC COMPLETE ====="
