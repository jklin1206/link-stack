#!/bin/sh
# install.sh [--no-browsers]   link the skills into Claude Code and Codex, get the UI library, and set up link-review
# install.sh --uninstall       remove only the links that this script made
set -eu
REPO=$(cd "$(dirname "$0")" && pwd -P)
STACK=$HOME/.link-stack
HIDDEN=" prototype "
LIBRARY=https://github.com/jklin1206/ui-library

folders() {
  echo "$HOME/.claude/skills"
  [ ! -d "$HOME/.codex" ] || echo "$HOME/.codex/skills"
}
ours() { [ -L "$1" ] && case $(readlink "$1") in "$STACK"/skills/*) true ;; *) false ;; esac; }

if [ "${1:-}" = --uninstall ]; then
  folders | while read -r folder; do
    for link in "$folder"/*; do if ours "$link"; then rm "$link"; echo "removed $link"; fi; done
  done
  echo "The repo stays in $REPO. Remove the link-review server in T3 Code: Settings, Tools."
  exit
fi

command -v node >/dev/null || { echo "Install Node 22 or newer first."; exit 1; }
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 22 ] || { echo "Node 22 or newer is needed. This is $(node -v)."; exit 1; }
command -v git >/dev/null || { echo "Install git first."; exit 1; }
command -v ffmpeg >/dev/null || echo "Note: without ffmpeg, large pictures and videos do not fit in a card. brew install ffmpeg"

[ ! -L "$STACK" ] && [ "$(cd "$STACK" 2>/dev/null && pwd -P)" = "$REPO" ] || { echo "This folder must be $STACK. Clone or move it there, then run this again."; exit 1; }

if [ -d "$STACK/ui-library/.git" ]; then git -C "$STACK/ui-library" pull -q --ff-only; else git clone -q "$LIBRARY" "$STACK/ui-library"; fi

folders | while read -r folder; do
  mkdir -p "$folder"
  for link in "$folder"/*; do if ours "$link" && [ ! -e "$link" ]; then rm "$link"; echo "removed old $link"; fi; done
  for path in "$STACK"/skills/*/; do
    skill=$(basename "$path")
    case $HIDDEN in *" $skill "*) continue ;; esac
    case $folder:$skill in "$HOME/.codex/skills:codex-computer") continue ;; esac
    link=$folder/$skill
    if ours "$link"; then continue; fi
    if [ -e "$link" ] || [ -L "$link" ]; then echo "SKIPPED $link: you already have one"; continue; fi
    ln -s "$STACK/skills/$skill" "$link"
    echo "linked $link"
  done
done

cd "$REPO/link-review"
npm ci --no-audit --no-fund
[ "${1:-}" = --no-browsers ] || npx playwright-core install chromium webkit

cat <<END

Skills are installed. Two steps are yours, because they change your own settings:

1. T3 Code: Settings, Tools, add a server named link-review with this command:
   $STACK/link-review/server.mjs
2. Claude Code: add the hook from the README to ~/.claude/settings.json, so a card ends the turn.
END
