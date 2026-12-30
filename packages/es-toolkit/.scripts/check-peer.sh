# `yarn explain peer-requirements` prints one line per peer requirement and marks the unmet ones with ✘.
# It exits with 0 either way, so this script turns the marks into an exit code.
REQUIREMENTS=$(yarn explain peer-requirements) || exit 1
OUT=$(echo "$REQUIREMENTS" | grep '✘')
if [ -z "$OUT" ]; then
  echo "No Peer Dependency Errors Found."
else
  echo "$OUT"
  echo "Some peer dependencies are incorrectly met; run yarn explain peer-requirements <hash> for details, where <hash> is the six-letter p-prefixed code"
  exit 1
fi
