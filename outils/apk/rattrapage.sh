#!/usr/bin/env bash
# Rattrapage de la veille des APK (#247), lancé sur le PC de Marie par le minuteur systemd
# veille-apk.timer : chaque vendredi à 18 h, ou au premier démarrage qui suit si le PC était éteint.
# Vérifie que la veille du vendredi a bien tourné sur GitHub ; sinon, la lance (et prévient).
set -u
DEPOT=marietiers59/e-portfolio
WF=veille-apk.yml
ATTENTE_GITHUB=3600     # GitHub lance parfois ses tâches planifiées en retard : on lui laisse 1 h

dire() { echo "veille des APK : $*"; command -v notify-send >/dev/null && notify-send -a "Portfolio" "Veille des APK" "$*"; }

command -v gh >/dev/null || { dire "gh est introuvable (sudo dnf install gh, puis gh auth login)"; exit 1; }

# Réseau : au démarrage, il peut tarder un peu (10 min au plus)
for _ in $(seq 1 60); do gh api rate_limit >/dev/null 2>&1 && break; sleep 10; done
gh api rate_limit >/dev/null 2>&1 || { dire "pas de connexion à GitHub, nouvel essai au prochain démarrage"; exit 1; }

# Dernier vendredi 18 h (heure de Paris) déjà passé
if [ "$(TZ=Europe/Paris date +%u)" -eq 5 ] && [ "$(TZ=Europe/Paris date +%H)" -ge 18 ]; then jour=today; else jour="last friday"; fi
reference=$(TZ=Europe/Paris date -d "$jour 18:00" +%s)

etat() {   # état des veilles lancées depuis la référence : reussie, en_cours <id>, echouee ou aucune
  gh run list -R "$DEPOT" -w "$WF" --limit 20 --json databaseId,createdAt,status,conclusion \
    --jq '.[] | "\(.createdAt) \(.status) \(.conclusion) \(.databaseId)"' 2>/dev/null |
  while read -r cree statut conclusion id; do
    [ "$(date -d "$cree" +%s)" -ge "$reference" ] || continue
    if [ "$conclusion" = success ]; then echo reussie; return; fi
    if [ "$statut" != completed ]; then echo "en_cours $id"; return; fi
    echo echouee
  done | sort -r | head -n 1
}

while :; do
  e=$(etat)
  case "$e" in
    reussie) echo "veille des APK : celle du $(date -d "@$reference" '+%d/%m') a bien tourné"; exit 0 ;;
    en_cours*) gh run watch -R "$DEPOT" "${e#en_cours }" >/dev/null 2>&1 || sleep 60; continue ;;
    echouee) break ;;
    *) [ "$(date +%s)" -lt $((reference + ATTENTE_GITHUB)) ] || break; sleep 300 ;;
  esac
done

if gh workflow run "$WF" -R "$DEPOT" -f motif="rattrapage depuis le PC de Marie" >/dev/null 2>&1; then
  dire "la veille du vendredi n'avait pas tourné : relancée depuis ce PC"
else
  dire "impossible de relancer la veille (gh auth status ?)"; exit 1
fi
