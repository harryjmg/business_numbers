#!/usr/bin/env node
/**
 * Script de synchronisation des dépenses business Punchlines vers Google Sheets
 * Format: Lignes avec JMG HARRY + nom dépense + montants par mois
 */

const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');
const { 
    parseBankData, 
    findLatestBankExport 
} = require('./parse_bank_data.js');

// Configuration
const SHEET_ID = '1gnDuJBqELTbedXch9QMLh8NmJo7SvgWsjG_Z-kkbew0';
const SERVICE_ACCOUNT_FILE = '/Users/harry/Downloads/harry-jmg-5dcfc4e1e651.json';

// Mapping des colonnes par mois (basé sur l'analyse du sheet)
const MONTH_COLUMNS = {
    '2025-05': 'C', // Mai 2025
    '2025-06': 'D', // Juin 2025  
    '2025-07': 'E', // Juillet 2025
    '2025-08': 'F', // Août 2025
    '2025-09': 'G', // Septembre 2025
    '2025-10': 'H', // Octobre 2025
    '2025-11': 'I', // Novembre 2025
    '2025-12': 'J', // Décembre 2025
    '2026-01': 'K', // Janvier 2026
    '2026-02': 'L', // Février 2026
    '2026-03': 'M'  // Mars 2026
};

/**
 * Initialise l'authentification Google Sheets
 */
async function initializeAuth() {
    try {
        console.log('🔑 Initialisation de l\'authentification Google Sheets...');
        
        const serviceAccount = JSON.parse(fs.readFileSync(SERVICE_ACCOUNT_FILE, 'utf8'));
        
        const auth = new google.auth.GoogleAuth({
            credentials: serviceAccount,
            scopes: ['https://www.googleapis.com/auth/spreadsheets']
        });
        
        const sheets = google.sheets({ version: 'v4', auth });
        console.log('✅ Authentification réussie');
        
        return sheets;
    } catch (error) {
        console.error('❌ Erreur d\'authentification:', error.message);
        throw error;
    }
}

/**
 * Normalise le nom d'une dépense pour le groupement
 */
function normalizeExpenseName(contrepartie) {
    // Nettoyer et standardiser les noms
    let name = contrepartie
        .replace(/^CURSOR.*/, 'Cursor')
        .replace(/^TIKTOK.*|^TikTok.*/, 'TikTok Ads')
        .replace(/^APPSCREENS.*/, 'AppScreens')
        .replace(/^5EUROS.*/, '5Euros')
        .replace(/^POST-BRIDGE.*/, 'Post-Bridge')
        .replace(/^REBRANDLY.*/, 'Rebrandly')
        .replace(/^CLAUDE\.AI.*|^ANTHROPIC.*/, 'Claude AI')
        .replace(/^SCREENSDESIGN.*/, 'ScreensDesign')
        .replace(/^FIGMA.*/, 'Figma')
        .replace(/^ICON\s*AI.*/, 'Icon AI')
        .replace(/^LOVABLE.*/, 'Lovable')
        .replace(/^650\s*INDUSTRIES.*|^EXPO.*/, 'Expo')
        .replace(/^META.*|^FACEBOOK.*|^FACEBK.*|^INSTAGRAM.*/, 'Meta')
        .replace(/^METRICOOL.*/, 'Metricool')
        .replace(/^FORWARDEMAIL.*/, 'ForwardEmail')
        .replace(/^FIVERR.*|^Fiverr.*/, 'Fiverr')
        .replace(/^CLARA.*|^ANAIS.*|^ANAÏS.*/, 'Créatrices')
        .trim();
    
    return name;
}

/**
 * Parse une date du format DD-MM-YYYY HH:mm:ss vers un objet Date
 */
function parseCustomDate(dateString) {
    if (!dateString) return null;
    
    // Format: "11-08-2025 08:37:24"
    const parts = dateString.split(' ')[0].split('-'); // Prendre seulement la partie date
    
    if (parts.length !== 3) return null;
    
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1; // JavaScript months sont 0-indexed
    const year = parseInt(parts[2], 10);
    
    return new Date(year, month, day);
}

/**
 * Groupe les transactions par nom de dépense et par mois
 */
function groupTransactionsByExpenseAndMonth(transactions) {
    const grouped = {};
    
    transactions.forEach(transaction => {
        // Parser la date correctement
        const date = parseCustomDate(transaction.date);
        
        if (!date || isNaN(date.getTime())) {
            console.log(`⚠️  Date invalide pour ${transaction.contrepartie}: ${transaction.date}`);
            return;
        }
        
        // Extraire le mois au format YYYY-MM
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        
        // Normaliser le nom de la dépense
        const expenseName = normalizeExpenseName(transaction.contrepartie);
        
        // Initialiser la structure si nécessaire
        if (!grouped[expenseName]) {
            grouped[expenseName] = {};
        }
        
        if (!grouped[expenseName][monthKey]) {
            grouped[expenseName][monthKey] = 0;
        }
        
        // Ajouter le montant (en valeur absolue car ce sont des dépenses)
        grouped[expenseName][monthKey] += Math.abs(transaction.montant);
        
        console.log(`📝 ${expenseName} - ${monthKey}: +${Math.abs(transaction.montant).toFixed(2)}€`);
    });
    
    return grouped;
}

/**
 * Convertit les données groupées en format pour Google Sheets
 */
function convertToSheetRows(groupedData) {
    const rows = [];
    
    Object.entries(groupedData).forEach(([expenseName, monthlyData]) => {
        console.log(`\n💰 ${expenseName}:`);
        
        // Créer la ligne : [JMG HARRY, ExpenseName, Mai, Juin, Juillet, ...]
        const row = ['JMG HARRY', expenseName];
        
        // Calculer le total pour cette dépense
        let totalAmount = 0;
        
        // Remplir les colonnes par mois (C à M)
        Object.entries(MONTH_COLUMNS).forEach(([monthKey, column]) => {
            const amount = monthlyData[monthKey] || 0;
            // Format français : virgule au lieu de point
            const formattedAmount = amount > 0 ? amount.toFixed(2).replace('.', ',') : '';
            row.push(formattedAmount);
            
            if (amount > 0) {
                console.log(`   ${monthKey}: ${amount.toFixed(2)}€`);
                totalAmount += amount;
            }
        });
        
        console.log(`   💵 Total: ${totalAmount.toFixed(2)}€`);
        
        rows.push({
            data: row,
            expenseName: expenseName,
            total: totalAmount
        });
    });
    
    // Trier par nom de dépense
    rows.sort((a, b) => a.expenseName.localeCompare(b.expenseName));
    
    return rows;
}

/**
 * Trouve la position de la ligne "TOTAL JMG" pour insérer avant
 */
async function findTotalJmgRow(sheets) {
    try {
        console.log('📍 Recherche de la ligne "TOTAL JMG"...');
        
        // Lire une plage plus large pour trouver TOTAL JMG
        const response = await sheets.spreadsheets.values.get({
            spreadsheetId: SHEET_ID,
            range: 'A1:A20', // Chercher dans les 20 premières lignes
        });
        
        const values = response.data.values || [];
        
        for (let i = 0; i < values.length; i++) {
            const cellValue = values[i][0];
            if (cellValue && cellValue.toString().includes('TOTAL JMG')) {
                const totalRow = i + 1; // +1 car les indices commencent à 0
                console.log(`✅ Ligne "TOTAL JMG" trouvée : ligne ${totalRow}`);
                return totalRow;
            }
        }
        
        // Si pas trouvé, utiliser ligne 7 par défaut (après ligne 6 des dépenses)
        console.log('⚠️ "TOTAL JMG" non trouvé, insertion à la ligne 7 par défaut');
        return 7;
        
    } catch (error) {
        console.error('❌ Erreur lors de la recherche de TOTAL JMG:', error.message);
        return 7; // Valeur par défaut
    }
}

/**
 * Lit les dépenses actuelles entre "DEPENSES" et "TOTAL JMG"
 */
async function readCurrentExpenses(sheets, totalRow) {
    try {
        console.log('📖 Lecture des dépenses existantes...');
        
        // Lire de la ligne 4 jusqu'à la ligne avant TOTAL JMG
        const endRow = totalRow - 1;
        const range = `A4:M${endRow}`;
        
        console.log(`📋 Lecture de la plage: ${range}`);
        
        const response = await sheets.spreadsheets.values.get({
            spreadsheetId: SHEET_ID,
            range: range,
        });
        
        const values = response.data.values || [];
        
        // Filtrer les lignes qui sont effectivement des dépenses JMG HARRY
        const expenseRows = values.filter(row => 
            row[0] && row[0].toString() === 'JMG HARRY' && row[1]
        );
        
        console.log(`📊 ${expenseRows.length} lignes de dépenses JMG HARRY trouvées`);
        
        return { expenseRows, totalRow, currentRange: range };
        
    } catch (error) {
        console.error('❌ Erreur lors de la lecture des dépenses actuelles:', error.message);
        throw error;
    }
}

/**
 * Vérifie si une dépense existe déjà dans les lignes actuelles
 */
function isExpenseAlreadyExists(existingRows, newExpenseRow) {
    const newExpenseName = newExpenseRow.data[1]; // Colonne B (nom de la dépense)
    
    return existingRows.some(row => {
        const existingName = row[1]; // Colonne B de la ligne existante
        return existingName && existingName.toString() === newExpenseName;
    });
}

/**
 * Insère de nouvelles lignes avant TOTAL JMG et met à jour avec les dépenses
 */
async function insertExpenseRows(sheets, expenseRows) {
    try {
        // 1. Trouver la position de TOTAL JMG
        const totalRow = await findTotalJmgRow(sheets);
        
        // 2. Lire les dépenses actuelles
        const currentData = await readCurrentExpenses(sheets, totalRow);
        
        // 3. Filtrer les nouvelles dépenses (qui n'existent pas déjà)
        const newExpenses = expenseRows.filter(expenseRow => {
            const exists = isExpenseAlreadyExists(currentData.expenseRows, expenseRow);
            if (exists) {
                console.log(`⏭️  Dépense déjà présente: ${expenseRow.expenseName}`);
            }
            return !exists;
        });
        
        if (newExpenses.length === 0) {
            console.log('📋 Aucune nouvelle dépense à ajouter');
            return { 
                added: 0, 
                skipped: expenseRows.length - newExpenses.length,
                totalRow: totalRow 
            };
        }
        
        console.log(`📝 ${newExpenses.length} nouvelles dépenses à ajouter...`);
        
        // 4. Insérer des lignes vides avant TOTAL JMG
        console.log(`🔧 Insertion de ${newExpenses.length} nouvelles lignes avant la ligne ${totalRow}...`);
        
        await sheets.spreadsheets.batchUpdate({
            spreadsheetId: SHEET_ID,
            resource: {
                requests: [{
                    insertDimension: {
                        range: {
                            sheetId: 0, // Premier onglet
                            dimension: 'ROWS',
                            startIndex: totalRow - 1, // Insérer avant TOTAL JMG (0-indexed)
                            endIndex: totalRow - 1 + newExpenses.length
                        },
                        inheritFromBefore: false
                    }
                }]
            }
        });
        
        console.log('✅ Lignes insérées dans la structure du sheet');
        
        // 5. Remplir les nouvelles lignes avec les données des dépenses
        const insertionRow = totalRow; // Maintenant c'est la nouvelle position avant TOTAL JMG
        const range = `A${insertionRow}:M${insertionRow + newExpenses.length - 1}`;
        
        console.log(`📍 Remplissage de la plage: ${range}`);
        
        const values = newExpenses.map(row => row.data);
        
        await sheets.spreadsheets.values.update({
            spreadsheetId: SHEET_ID,
            range: range,
            valueInputOption: 'USER_ENTERED',
            resource: {
                values: values
            }
        });
        
        console.log('✅ Dépenses insérées avec succès');
        
        // Afficher le détail des lignes ajoutées
        console.log('\n💼 Nouvelles dépenses ajoutées:');
        newExpenses.forEach((expenseRow, index) => {
            const lineNumber = insertionRow + index;
            console.log(`   Ligne ${lineNumber}: ${expenseRow.expenseName} - Total: ${expenseRow.total.toFixed(2)}€`);
        });
        
        return { 
            added: newExpenses.length, 
            skipped: expenseRows.length - newExpenses.length,
            insertionRow: insertionRow,
            newTotalRow: totalRow + newExpenses.length
        };
        
    } catch (error) {
        console.error('❌ Erreur lors de l\'insertion:', error.message);
        throw error;
    }
}

/**
 * Fonction principale
 */
async function main() {
    try {
        console.log('💼 SYNCHRONISATION DES DÉPENSES PUNCHLINES (FORMAT MENSUEL)');
        console.log('======================================================================\n');
        
        // 1. Déterminer le fichier à traiter
        let csvFilePath;
        
        if (process.argv[2]) {
            csvFilePath = process.argv[2];
            console.log(`📄 Fichier spécifié: ${csvFilePath}`);
        } else {
            csvFilePath = findLatestBankExport('.');
        }
        
        if (!fs.existsSync(csvFilePath)) {
            throw new Error(`Fichier non trouvé: ${csvFilePath}`);
        }
        
        // 2. Parser les données bancaires
        const transactions = parseBankData(csvFilePath);
        
        if (transactions.length === 0) {
            console.log('\n🎯 Aucune dépense Punchlines trouvée dans l\'export bancaire');
            return;
        }
        
        // 3. Grouper par dépense et par mois
        console.log('\n📊 Groupement des dépenses par nom et par mois...');
        const groupedData = groupTransactionsByExpenseAndMonth(transactions);
        
        // 4. Convertir en format Google Sheets
        const expenseRows = convertToSheetRows(groupedData);
        
        if (expenseRows.length === 0) {
            console.log('\n🎯 Aucune donnée à insérer');
            return;
        }
        
        // 5. Initialiser Google Sheets
        const sheets = await initializeAuth();
        
        // 6. Mode de mise à jour : remplacer complètement les données existantes
        console.log('🔄 Mode de remplacement complet des dépenses...');
        
        // Effacer les données existantes et réinsérer tout proprement
        await sheets.spreadsheets.values.clear({
            spreadsheetId: SHEET_ID,
            range: 'A4:M50' // Large plage pour nettoyer
        });
        
        // Insérer toutes les dépenses
        const values = expenseRows.map(row => row.data);
        const dataRange = `A4:M${3 + values.length}`;
        
        await sheets.spreadsheets.values.update({
            spreadsheetId: SHEET_ID,
            range: dataRange,
            valueInputOption: 'USER_ENTERED',
            resource: {
                values: values
            }
        });
        
        // Ajouter la ligne de total avec formules
        const totalRow = 4 + values.length;
        const totalRowData = [
            'TOTAL JMG',
            'TOTAL',
            `=SUM(C4:C${totalRow - 1})`, // Mai 2025
            `=SUM(D4:D${totalRow - 1})`, // Juin 2025  
            `=SUM(E4:E${totalRow - 1})`, // Juillet 2025
            `=SUM(F4:F${totalRow - 1})`, // Août 2025
            `=SUM(G4:G${totalRow - 1})`, // Septembre 2025
            `=SUM(H4:H${totalRow - 1})`, // Octobre 2025
            `=SUM(I4:I${totalRow - 1})`, // Novembre 2025
            `=SUM(J4:J${totalRow - 1})`, // Décembre 2025
            `=SUM(K4:K${totalRow - 1})`, // Janvier 2026
            `=SUM(L4:L${totalRow - 1})`, // Février 2026
            `=SUM(M4:M${totalRow - 1})`  // Mars 2026
        ];
        
        await sheets.spreadsheets.values.update({
            spreadsheetId: SHEET_ID,
            range: `A${totalRow}:M${totalRow}`,
            valueInputOption: 'USER_ENTERED',
            resource: {
                values: [totalRowData]
            }
        });
        
        const result = { 
            added: expenseRows.length, 
            skipped: 0,
            dataRange: dataRange,
            totalRow: totalRow
        };
        
        // 7. Résumé final
        console.log('\n🎉 SYNCHRONISATION TERMINÉE !');
        console.log('======================================================================');
        console.log(`📊 Résumé:`);
        console.log(`   • ${result.added} dépenses synchronisées`);
        console.log(`   • ${Object.keys(groupedData).length} types de dépenses différents`);
        console.log(`   • Plage des données: ${result.dataRange}`);
        console.log(`   • Ligne TOTAL JMG: ligne ${result.totalRow} (avec formules)`);
        
        const totalAmount = expenseRows.reduce((sum, row) => sum + row.total, 0);
        console.log(`   • Montant total des dépenses: ${totalAmount.toFixed(2)}€`);
        
        console.log(`\n💡 Sheet complètement rafraîchi avec toutes les dépenses et les totaux !`);
        console.log(`📊 Formules SUM automatiques ajoutées pour chaque mois.`);
        console.log(`🗓️  Fichier traité: ${path.basename(csvFilePath)}`);
        
    } catch (error) {
        console.error('\n❌ ERREUR DURANT LA SYNCHRONISATION');
        console.error('======================================================================');
        console.error(`💥 ${error.message}`);
        
        if (error.stack) {
            console.error('\nDétails techniques:');
            console.error(error.stack);
        }
        
        process.exit(1);
    }
}

// Exécuter le script si appelé directement
if (require.main === module) {
    main();
}

module.exports = { main, groupTransactionsByExpenseAndMonth, convertToSheetRows };