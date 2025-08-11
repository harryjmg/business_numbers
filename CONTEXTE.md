# CONTEXTE DU PROJET BUSINESS_NUMBERS

## 🎯 Objectif
Automatiser l'extraction et la synchronisation des dépenses business Punchlines depuis les exports bancaires vers Google Sheets.

## 📁 Structure du Projet
```
business_numbers/
├── CONTEXTE.md                 # Ce fichier
├── CLAUDE.md                   # Documentation pour Claude Code
├── README.md                   # Documentation générale
├── package.json                # Dépendances Node.js
├── bank_export.csv             # Export bancaire (342 transactions)
│
├── parse_bank_data.js          # Module de parsing et filtrage CSV
├── sync_business_v2.js         # Script principal (VERSION FINALE)
├── sync_business.js            # Ancienne version (colonne B)
├── sync_business.sh            # Script bash de lancement
└── clean_and_fix_sheet.js      # Script de nettoyage (one-shot)
```

## ⚡ Usage Principal
```bash
# Commande principale
node sync_business_v2.js

# Ou avec un fichier spécifique
node sync_business_v2.js bank_export.csv
```

## 🔧 Configuration
- **Google Sheet ID**: `1gnDuJBqELTbedXch9QMLh8NmJo7SvgWsjG_Z-kkbew0`
- **Service Account**: `/Users/harry/Downloads/harry-jmg-5dcfc4e1e651.json`
- **Format de sortie**: Lignes avec format mensuel (colonnes C à M)
- **Format nombres**: Français (virgules) pour compatibilité formules

## 📊 Données Traitées
- **Source**: Export bancaire CSV (format Qonto)
- **Total transactions**: 342
- **Dépenses Punchlines**: 96 (€5,260.51)
- **Types de dépenses**: 18 catégories différentes

### Top Dépenses
1. **TikTok Ads**: €2,714.78
2. **5Euros** (créatrices): €497.50
3. **Meta/Facebook**: €455.02
4. **Cursor** (AI): €306.63
5. **Créatrices** (Clara + Anaïs): €480.00

## 🔍 Logique de Filtrage
**Mots-clés Punchlines** (dans `parse_bank_data.js`):
```javascript
const PUNCHLINES_KEYWORDS = [
    'CURSOR', 'APPSCREENS.COM', 'TIKTOK ADS', 'POST-BRIDGE',
    '5EUROS', 'REBRANDLY', 'ANTHROPIC', 'CLAUDE.AI',
    'SCREENSDESIGN.COM', 'FIGMA', 'ICON AI', 'LOVABLE',
    'EXPO', 'META', 'FACEBOOK', 'FACEBK', 'INSTAGRAM',
    'METRICOOL', 'FORWARDEMAIL', 'FIVERR', 'CLARA', 'ANAIS', 'ANAÏS'
];
```

## 📈 Format Google Sheets
- **Colonnes A-B**: JMG HARRY + Nom dépense
- **Colonnes C-M**: Mai 2025 → Mars 2026
- **Dernière ligne**: TOTAL JMG avec formules SUM automatiques
- **Placement**: Lignes 4-21 (données) + ligne 22 (totaux)

## 🚀 Évolution du Projet

### V1 (`sync_business.js`)
- Insertion en colonne B simple
- Format liste chronologique
- Problème de doublons

### V2 (`sync_business_v2.js`) ⭐ VERSION ACTUELLE
- Format mensuel (colonnes)
- Remplacement complet des données
- Formules SUM automatiques
- Format français (virgules)
- Plus de doublons

## 🔧 Résolution des Problèmes

### Problème 1: Meta manquant
**Cause**: Meta apparaît comme "FACEBK" dans les exports
**Solution**: Ajout du mot-clé "FACEBK" dans la liste

### Problème 2: Doublons
**Cause**: Insertion incrémentale créait des duplicatas
**Solution**: Remplacement complet des données (clear + insert)

### Problème 3: Format français
**Cause**: Points décimaux incompatibles avec formules Google Sheets
**Solution**: `.replace('.', ',')` pour format français

### Problème 4: Totaux manuels
**Cause**: Pas de calculs automatiques
**Solution**: Génération de formules `=SUM(C4:C21)` dynamiques

## 📝 Notes Importantes
1. **Service Account**: Doit avoir accès au Google Sheet
2. **Format CSV**: Qonto format avec `;` comme séparateur
3. **Dates**: Format DD-MM-YYYY HH:mm:ss (parsing custom)
4. **Montants**: Négatifs pour dépenses, format français avec virgule
5. **Replacement**: Toujours effacer A4:M50 puis réinsérer tout

## 🎯 Prochaines Améliorations Possibles

### 🚀 PRIORITÉ 1 - Gestion des Revenus et Répartition
- [ ] **Collecter les revenus mensuels** depuis l'export bancaire
- [ ] **Calcul automatique des bénéfices** (Revenus - Dépenses)
- [ ] **Répartition Harry/Kim** :
  - Kim : 20% des bénéfices (associée marketing)
  - Harry : 80% des bénéfices
- [ ] **Gestion des dépenses avancées par Harry**
  - Déduction des dépenses du montant de Harry
  - Calcul net pour chaque associé
- [ ] **Tableau de répartition automatique** dans Google Sheets
  - Colonnes revenus mensuels
  - Calcul bénéfices nets
  - Répartition 80/20 automatique
  - Prise en compte des avances de frais

### 💡 Logique de Calcul à Implémenter
```
Revenus du mois = [extraction depuis export bancaire]
Dépenses du mois = [système actuel]
Bénéfice brut = Revenus - Dépenses
Part Kim (20%) = Bénéfice brut × 0.20
Part Harry (80%) = Bénéfice brut × 0.80 - Dépenses avancées par Harry
```

### 🔧 Autres Améliorations
- [ ] Support d'autres banques
- [ ] Interface web simple
- [ ] Notifications email des synchronisations
- [ ] Historique des synchronisations
- [ ] Backup automatique des données