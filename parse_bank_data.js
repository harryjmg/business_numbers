#!/usr/bin/env node
/**
 * Module de parsing et filtrage des données bancaires
 * Extrait uniquement les dépenses liées au business Punchlines
 */

const fs = require('fs');
const path = require('path');

// Liste des contreparties considérées comme des dépenses Punchlines
const PUNCHLINES_KEYWORDS = [
    'CURSOR',
    'APPSCREENS.COM',
    'TIKTOK ADS',
    'TIKTOK ADVERTISING',
    'POST-BRIDGE',
    '5EUROS',
    'REBRANDLY',
    'ANTHROPIC',
    'CLAUDE.AI',
    'SCREENSDESIGN.COM',
    'FIGMA',
    'ICON AI',
    'ICON.AI',
    'LOVABLE',
    'EXPO',
    'META',
    'FACEBOOK',
    'FACEBK',
    'INSTAGRAM',
    'METRICOOL',
    'FORWARDEMAIL',
    'FORWARD EMAIL',
    'FIVERR',
    'FIVER',
    'CLARA',
    'ANAIS',
    'ANAÏS'
];

/**
 * Parse un fichier CSV bancaire et filtre les dépenses Punchlines
 * @param {string} csvFilePath - Chemin vers le fichier CSV
 * @returns {Array} Array des transactions Punchlines
 */
function parseBankData(csvFilePath) {
    try {
        console.log(`📄 Lecture du fichier: ${csvFilePath}`);
        
        const csvContent = fs.readFileSync(csvFilePath, 'utf-8');
        const lines = csvContent.split('\n').filter(line => line.trim());
        
        if (lines.length === 0) {
            throw new Error('Fichier CSV vide');
        }
        
        // Parse l'en-tête
        const headers = lines[0].split(';');
        console.log(`📋 Colonnes détectées: ${headers.join(', ')}`);
        
        const transactions = [];
        
        // Parse chaque ligne (en ignorant l'en-tête)
        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(';');
            
            if (values.length !== headers.length) {
                console.log(`⚠️  Ligne ${i + 1} ignorée (format incorrect)`);
                continue;
            }
            
            const transaction = {
                date: values[0]?.trim(),
                contrepartie: values[1]?.trim(),
                montant: parseFloat(values[2]?.trim().replace(',', '.')),
                montantStr: values[2]?.trim(),
                lineNumber: i + 1
            };
            
            // Vérifier si c'est une dépense (montant négatif)
            if (transaction.montant >= 0) {
                continue; // Ignorer les revenus/crédits
            }
            
            // Vérifier si c'est une dépense Punchlines
            if (isPunchlinesTransaction(transaction.contrepartie)) {
                transaction.isPunchlines = true;
                transactions.push(transaction);
                console.log(`✅ Dépense Punchlines trouvée: ${transaction.contrepartie} ${transaction.montantStr}€`);
            }
        }
        
        console.log(`\n🎯 Résumé du filtrage:`);
        console.log(`   • Total lignes traitées: ${lines.length - 1}`);
        console.log(`   • Dépenses Punchlines trouvées: ${transactions.length}`);
        
        if (transactions.length > 0) {
            const totalAmount = transactions.reduce((sum, t) => sum + Math.abs(t.montant), 0);
            console.log(`   • Montant total des dépenses Punchlines: ${totalAmount.toFixed(2)}€`);
        }
        
        return transactions;
        
    } catch (error) {
        console.error(`❌ Erreur lors du parsing: ${error.message}`);
        throw error;
    }
}

/**
 * Vérifie si une contrepartie correspond à une dépense Punchlines
 * @param {string} contrepartie - Nom de la contrepartie
 * @returns {boolean} True si c'est une dépense Punchlines
 */
function isPunchlinesTransaction(contrepartie) {
    if (!contrepartie || typeof contrepartie !== 'string') {
        return false;
    }
    
    const contrepartieUpper = contrepartie.toUpperCase();
    
    return PUNCHLINES_KEYWORDS.some(keyword => {
        return contrepartieUpper.includes(keyword.toUpperCase());
    });
}

/**
 * Formate une transaction pour l'insertion dans Google Sheets
 * @param {Object} transaction - Transaction à formater
 * @returns {Object} Transaction formatée
 */
function formatTransactionForSheets(transaction) {
    // Formater la date au format français (dd/mm/yyyy)
    const dateObj = new Date(transaction.date);
    const formattedDate = dateObj.toLocaleDateString('fr-FR');
    
    return {
        date: formattedDate,
        description: transaction.contrepartie,
        amount: Math.abs(transaction.montant), // Montant en positif pour les dépenses
        amountFormatted: `${Math.abs(transaction.montant).toFixed(2)}€`,
        originalDate: transaction.date
    };
}

/**
 * Trouve automatiquement le fichier d'export bancaire le plus récent
 * @param {string} directory - Dossier à scanner
 * @returns {string} Chemin vers le fichier le plus récent
 */
function findLatestBankExport(directory = '.') {
    const possibleFiles = [
        'bank_export.csv',
        'export_bancaire.csv',
        'transactions.csv'
    ];
    
    // Chercher d'abord les fichiers nommés explicitement
    for (const fileName of possibleFiles) {
        const filePath = path.join(directory, fileName);
        if (fs.existsSync(filePath)) {
            return filePath;
        }
    }
    
    // Sinon, chercher les fichiers CSV avec pattern de date
    const files = fs.readdirSync(directory)
        .filter(file => file.endsWith('.csv') && file.includes('jmg_harry'))
        .map(file => ({
            name: file,
            path: path.join(directory, file),
            mtime: fs.statSync(path.join(directory, file)).mtime
        }))
        .sort((a, b) => b.mtime - a.mtime);
    
    if (files.length > 0) {
        console.log(`📄 Fichier d'export bancaire détecté: ${files[0].name}`);
        return files[0].path;
    }
    
    throw new Error('Aucun fichier d\'export bancaire trouvé');
}

module.exports = {
    parseBankData,
    isPunchlinesTransaction,
    formatTransactionForSheets,
    findLatestBankExport,
    PUNCHLINES_KEYWORDS
};