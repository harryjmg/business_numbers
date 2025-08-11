# 💼 Business Numbers - Extraction automatique des dépenses Punchlines

## 🎯 **Objectif**
Automatiser l'extraction des dépenses business Punchlines depuis ton export bancaire vers le Google Sheet "Business Number - Punchlines", en filtrant automatiquement les transactions business vs personnelles.

---

## 📋 **Fichiers du projet**

### 🔧 **Scripts principaux**
- **`sync_business.js`** - Script principal d'extraction et synchronisation
- **`parse_bank_data.js`** - Analyse et tri des données bancaires
- **`sync_business.sh`** - Script bash pour lancer facilement la synchronisation

---

## ⚡ **Usage quotidien**

### 🚀 **Commande simple**
```bash
cd /Users/harry/Dropbox/code/business_numbers
./sync_business.sh
```

### 💻 **Ou commande directe**
```bash
cd /Users/harry/Dropbox/code/business_numbers
node sync_business.js
```

---

## 🔧 **Configuration technique**

### 🗝️ **Authentification**
- **Compte de service Google** : `/Users/harry/Downloads/harry-jmg-5dcfc4e1e651.json`
- **API Google Sheets** : Accès en écriture aux feuilles de calcul

### 📋 **Google Sheet cible**
- **ID** : `1gnDuJBqELTbedXch9QMLh8NmJo7SvgWsjG_Z-kkbew0`
- **Nom** : "Business Number - Punchlines"
- **Colonne cible** : Colonne B (dépenses)

---

## 🚀 **Installation et première utilisation**

### 📦 **Dépendances**
```bash
npm install googleapis
```

### 🎯 **Première synchronisation**
```bash
cd /Users/harry/Dropbox/code/business_numbers
node sync_business.js
```

---

**Développé pour automatiser le tri des dépenses business Punchlines** 🤖

---

*Créé le 11 août 2025*