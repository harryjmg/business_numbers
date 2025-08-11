#!/bin/bash
# Script de synchronisation des dépenses business Punchlines vers Google Sheets
# Usage: ./sync_business.sh [chemin_vers_export_bancaire]

echo "💼 Synchronisation des dépenses business Punchlines..."
cd /Users/harry/Dropbox/code/business_numbers

# Si un fichier est passé en argument, l'utiliser
if [ $# -eq 1 ]; then
    echo "📄 Utilisation du fichier: $1"
    node sync_business.js "$1"
else
    echo "📄 Recherche automatique du fichier d'export bancaire..."
    node sync_business.js
fi