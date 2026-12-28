#!/bin/zsh
# Hand a computer task to Codex computer use, in a Herdr terminal named "computer".
#   run.sh "<task>"   send the task, wait, print Codex's report
#   run.sh wait       keep waiting (after the person answered an approval)
#   run.sh screen     print the end of Codex's screen
#   run.sh answer N   pick option N of the prompt Codex is showing, then keep waiting
# Exit 0: report printed. Exit 3: Codex is waiting on a prompt (approval or
# question); the screen is printed. Exit 4: still working after the wait.
set -u
T=computer
DIR=$HOME/.cache/codex-computer
mkdir -p "$DIR"

screen() { hc read $T 2>/dev/null | grep -v '^[[:space:]]*$' | tail -${1:-30}; }

finish() {
  local res st
  res=$(hc wait $T --timeout ${WAIT:-600} --json 2>/dev/null)
  st=$(print -r -- "$res" | sed -n 's/.*"status":"\([a-z]*\)".*/\1/p')
  local out=$(cat "$DIR/current" 2>/dev/null)
  if [[ -n "$out" && -s "$out" ]]; then cat "$out"; return 0; fi
  if [[ "$st" == blocked ]]; then
    echo "PROMPT: Codex is waiting. Answer with: run.sh answer <option number> (or the person answers in Herdr's \"computer\" terminal, then: run.sh wait)"
    screen 20; return 3
  fi
  if [[ "$st" == done ]]; then echo "Codex stopped without a report. Its screen:"; screen 30; return 0; fi
  echo "Still working ($st). Run: run.sh wait"; return 4
}

case "${1:-}" in
  "") echo 'usage: run.sh "<task>" | wait | screen'; exit 2 ;;
  wait) finish; exit $? ;;
  screen) screen 40; exit 0 ;;
  answer)
    n=${2:-}
    [[ "$n" == <1-9> ]] || { echo "usage: run.sh answer <option number>"; exit 2; }
    screen 12 | grep -q 'enter to submit' || { echo "No prompt is showing."; screen 12; exit 2; }
    for ((i = 1; i < n; i++)); do hc keys $T down >/dev/null; done
    hc keys $T enter >/dev/null
    finish; exit $? ;;
esac

out="$DIR/$(date +%Y%m%d-%H%M%S).md"
print -r -- "$out" > "$DIR/current"
prompt="$*

Use computer use for anything on screen. When finished, write your report to $out: what you did, what you saw (exact values), anything not done and why. Then stop."

if hc get $T 2>/dev/null | grep -q '"state":"live"'; then
  hc send $T "$prompt" >/dev/null
else
  hc rm $T >/dev/null 2>&1
  hc run --bg --name $T --cwd "$DIR" codex "$prompt" >/dev/null
fi
finish
