#!/usr/bin/env bash
# Export committed files only. Pipe no .env, QA files or working-tree changes into the release.
set -euo pipefail
cd "$(dirname "$0")/.."
out=${1:?Choose an existing output directory}
test -d "$out"
dest="$out/FoodAI-v2.zip"
if [[ -e "$dest" || -e "$dest.sha256" ]]; then
  echo "Choose a new directory to avoid overwriting a release." >&2
  exit 1
fi
rev=$(git rev-parse --verify HEAD)
echo "Packaging FoodAI-v2 from $rev"
git archive --format=zip --prefix=FoodAI-v2/ --output="$dest" "$rev"
unzip -tq "$dest"
(
  cd "$out"
  sha256sum FoodAI-v2.zip | tee FoodAI-v2.zip.sha256
)
