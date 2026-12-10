#!/bin/zsh
# Package app/ as a signed .wgt and install + launch it on the TV.
# Run it from the user's Terminal panel (Claude's Bash tool can't reach the LAN).
# Reads TV_IP and TIZEN_CERT_PROFILE from .env (never committed).
set -e
cd "$(dirname "$0")/.."
[ -f .env ] && source .env
TV="${TV_IP:?set TV_IP in .env}:26101"
PROFILE="${TIZEN_CERT_PROFILE:?set TIZEN_CERT_PROFILE in .env}"
T=~/tizen-studio/tools/ide/bin/tizen
SDB=~/tizen-studio/tools/sdb
BUILD="$(mktemp -d)"
cp app/* "$BUILD"/
# Opus lists: the private list address + key go into the package only (never into git)
if [ -n "$LISTS_URL" ] && [ -n "$LISTS_KEY" ]; then
  printf 'var LISTS = { url: "%s", key: "%s" };\n' "$LISTS_URL" "$LISTS_KEY" > "$BUILD/secrets.js"
fi
$SDB connect "$TV"
$T package -t wgt -s "$PROFILE" -- "$BUILD"
$T install -s "$TV" -n Home.wgt -- "$BUILD"
$T run -s "$TV" -p TGTEdash01.TVDashboard
echo INSTALL-DONE
