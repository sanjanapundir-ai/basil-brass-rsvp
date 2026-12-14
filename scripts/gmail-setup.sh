#!/bin/zsh
# Saves the Gmail address and app password to Vercel (Production, Secret) for real email delivery.
# Usage: zsh ~/Downloads/basil-brass/scripts/gmail-setup.sh
# The values go only to Vercel; nothing is written to disk or printed.
cd ~/Downloads/basil-brass || exit 1
echo ""
echo "=== Gmail settings for Basil & Brass ==="
user=""
while [[ -z "$user" ]]; do
  printf "1) Gmail address, then Enter: "
  read -r user
done
pass=""
while [[ -z "$pass" ]]; do
  printf "2) App password (16 letters; it stays hidden as you paste), then Enter: "
  read -rs pass
  echo ""
done
printf '%s' "$user" | npx --yes vercel@68.0.0 env add SMTP_USER --environment production --sensitive --force --yes >/dev/null 2>&1 \
  && echo "✓ SMTP_USER saved" || { echo "✗ SMTP_USER failed (run: cd ~/Downloads/basil-brass && npx vercel login)"; exit 1; }
printf '%s' "$pass" | npx --yes vercel@68.0.0 env add SMTP_PASS --environment production --sensitive --force --yes >/dev/null 2>&1 \
  && echo "✓ SMTP_PASS saved" || { echo "✗ SMTP_PASS failed"; exit 1; }
unset user pass
echo "Both saved. Tell Claude: done"
