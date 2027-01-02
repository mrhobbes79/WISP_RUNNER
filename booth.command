#!/bin/bash
# WISP RUNNER at a stand, macOS: double-click. Opens the game full screen and opens it again if it closes.
LANGUAGE=es # en, es or pt
GAME="wisp_runner_2.html"

cd "$(dirname "$0")" || exit 1
DIR=$PWD
DATA="$DIR/booth-data" # Chrome profile of the stand: today's board and the earlier ones live here
CHROME=${BOOTH_BROWSER:-"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"}
URL=${DIR//%/%25}; URL=${URL// /%20}; URL=${URL//\#/%23}; URL=${URL//\?/%3F}
URL="file://$URL/$GAME?booth=1&lang=$LANGUAGE"

if [ ! -x "$CHROME" ]; then echo "ES Falta Google Chrome.  EN Google Chrome is missing.  PT Falta o Google Chrome."; exit 1; fi
if ps -axo command | grep -v grep | grep -qF -- "--user-data-dir=$DATA"; then echo "ES Ya esta abierto.  EN Already open.  PT Ja esta aberto."; exit 1; fi
mkdir -p "$DATA"
caffeinate -di -w $$ & # the screen stays on while this window lives

while true; do
  rm -f "$DATA"/Singleton* # left by a crash, it can stop Chrome from opening
  clear
  echo "WISP RUNNER"
  echo
  echo "ES No cierres esta ventana. Panel del personal: Ctrl+Shift+B 2 s."
  echo "   Para cerrar: manten Cmd+Q y luego S en esta ventana."
  echo "EN Do not close this window. Staff panel: Ctrl+Shift+B 2 s."
  echo "   To close: hold Cmd+Q, then S in this window."
  echo "PT Nao feche esta janela. Painel da equipe: Ctrl+Shift+B 2 s."
  echo "   Para fechar: segure Cmd+Q e depois S nesta janela."
  "$CHROME" --kiosk --no-first-run --no-default-browser-check --hide-crash-restore-bubble --disable-search-engine-choice-screen --noerrdialogs --disable-features=Translate --autoplay-policy=no-user-gesture-required --user-data-dir="$DATA" "$URL" >/dev/null 2>&1
  open -b "${__CFBundleIdentifier:-com.apple.Terminal}" # this window to the front, so that S arrives here
  echo
  echo "ES Se abre otra vez en 5 s. S: parar."
  echo "EN Opens again in 5 s. S: stop."
  echo "PT Abre de novo em 5 s. S: parar."
  END=$((SECONDS + 5))
  while [ $SECONDS -lt $END ]; do
    read -rsn1 -t1 KEY && case $KEY in s|S) exit 0;; esac
  done
done
