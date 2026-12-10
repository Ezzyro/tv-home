#!/bin/zsh
# Saves the SmartThings token into .env (git-ignored) without showing it.
cd "$(dirname "$0")/.."
read -s "T?Paste SmartThings token, then press Enter: "
echo
[ -z "$T" ] && { echo "Nothing pasted, not saved."; exit 1; }
grep -v '^SMARTTHINGS_TOKEN=' .env > .env.tmp; echo "SMARTTHINGS_TOKEN=$T" >> .env.tmp; mv .env.tmp .env; chmod 600 .env
echo "TOKEN-SAVED"
