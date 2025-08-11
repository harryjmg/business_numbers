#!/usr/bin/env node
/**
 * Script de synchronisation des dépenses business Punchlines vers Google Sheets
 * Extrait les dépenses depuis l'export bancaire et les insère dans la colonne B
 */

const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');
const { 
    parseBankData, 
    formatTransactionForSheets, 
    findLatestBankExport 
} = require('./parse_bank_data.js');

// Configuration
const SHEET_ID = '1gnDuJBqELTbedXch9QMLh8NmJo7SvgWsjG_Z-kkbew0';
const SERVICE_ACCOUNT_FILE = '/Users/harry/Downloads/harry-jmg-5dcfc4e1e651.json';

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
 * Récupère les métadonnées du Google Sheet
 */
async function getSheetInfo(sheets) {
    try {
        console.log('📋 Récupération des informations du Google Sheet...');
        
        const response = await sheets.spreadsheets.get({
            spreadsheetId: SHEET_ID,
        });
        
        const sheetInfo = {
            title: response.data.properties.title,
            sheets: response.data.sheets.map(sheet => ({
                id: sheet.properties.sheetId,
                title: sheet.properties.title,
                rowCount: sheet.properties.gridProperties.rowCount,
                columnCount: sheet.properties.gridProperties.columnCount
            }))
        };
        
        console.log(`📊 Google Sheet: "${sheetInfo.title}"`);
        console.log(`📄 Onglets disponibles: ${sheetInfo.sheets.map(s => s.title).join(', ')}`);
        
        return sheetInfo;
        
    } catch (error) {
        console.error('❌ Erreur lors de la récupération des infos du sheet:', error.message);
        throw error;
    }
}

/**
 * Lit le contenu actuel de la colonne B
 */
async function readColumnB(sheets, sheetName = null) {
    try {
        const range = sheetName ? `${sheetName}!B:B` : 'B:B';
        console.log(`📖 Lecture de la colonne B${sheetName ? ` (onglet: ${sheetName})` : ''}...`);
        
        const response = await sheets.spreadsheets.values.get({
            spreadsheetId: SHEET_ID,
            range: range,
        });
        
        const values = response.data.values || [];
        console.log(`📊 ${values.length} lignes trouvées dans la colonne B`);
        
        return values.map(row => row[0] || ''); // Première colonne de chaque ligne
        
    } catch (error) {
        console.error('❌ Erreur lors de la lecture de la colonne B:', error.message);
        throw error;
    }
}

/**
 * Trouve la prochaine ligne vide dans la colonne B
 */
function findNextEmptyRow(columnBData) {
    let nextRow = 1;
    
    // Trouver la dernière ligne non vide
    for (let i = columnBData.length - 1; i >= 0; i--) {
        if (columnBData[i] && columnBData[i].trim() !== '') {
            nextRow = i + 2; // +2 car les indices commencent à 0 et on veut la ligne suivante
            break;
        }
    }
    
    return nextRow;
}

/**
 * Vérifie si une dépense existe déjà dans la colonne B
 */
function isExpenseAlreadyExists(columnBData, expense) {
    const searchString = `${expense.description} ${expense.amountFormatted}`;
    
    return columnBData.some(cellValue => {
        if (!cellValue) return false;
        const cellStr = cellValue.toString().toLowerCase();
        const searchStr = searchString.toLowerCase();
        
        // Recherche par nom de contrepartie ET montant
        return cellStr.includes(expense.description.toLowerCase()) && 
               cellStr.includes(expense.amountFormatted.toLowerCase());
    });
}

/**
 * Insère les nouvelles dépenses dans la colonne B
 */
async function insertExpenses(sheets, expenses, sheetName = null) {
    try {
        // Lire le contenu actuel de la colonne B
        const columnBData = await readColumnB(sheets, sheetName);
        
        // Filtrer les dépenses qui n'existent pas déjà
        const newExpenses = expenses.filter(expense => {
            const exists = isExpenseAlreadyExists(columnBData, expense);
            if (exists) {
                console.log(`⏭️  Dépense déjà présente: ${expense.description} ${expense.amountFormatted}`);
            }
            return !exists;
        });
        
        if (newExpenses.length === 0) {
            console.log('📋 Aucune nouvelle dépense à ajouter');
            return { added: 0, skipped: expenses.length - newExpenses.length };
        }
        
        console.log(`📝 ${newExpenses.length} nouvelles dépenses à ajouter...`);
        
        // Trouver la prochaine ligne vide
        const startRow = findNextEmptyRow(columnBData);
        
        // Préparer les données à insérer
        const valuesToInsert = newExpenses.map(expense => [
            `${expense.date} - ${expense.description} - ${expense.amountFormatted}`
        ]);
        
        // Définir la plage d'insertion
        const range = sheetName 
            ? `${sheetName}!B${startRow}:B${startRow + newExpenses.length - 1}`
            : `B${startRow}:B${startRow + newExpenses.length - 1}`;
        
        console.log(`📍 Insertion dans la plage: ${range}`);
        
        // Insérer les données
        await sheets.spreadsheets.values.update({
            spreadsheetId: SHEET_ID,
            range: range,
            valueInputOption: 'RAW',
            resource: {
                values: valuesToInsert
            }
        });
        
        console.log('✅ Dépenses insérées avec succès');
        
        // Afficher le détail des dépenses ajoutées
        console.log('\n💰 Nouvelles dépenses ajoutées:');
        newExpenses.forEach((expense, index) => {
            console.log(`   ${startRow + index}. ${expense.date} - ${expense.description} - ${expense.amountFormatted}`);
        });
        
        return { 
            added: newExpenses.length, 
            skipped: expenses.length - newExpenses.length,
            startRow: startRow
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
        console.log('💼 SYNCHRONISATION DES DÉPENSES PUNCHLINES');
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
        
        // 3. Formater pour Google Sheets
        const formattedExpenses = transactions.map(formatTransactionForSheets);
        
        // 4. Initialiser Google Sheets
        const sheets = await initializeAuth();
        
        // 5. Récupérer les infos du sheet
        const sheetInfo = await getSheetInfo(sheets);
        
        // 6. Utiliser le premier onglet par défaut
        const targetSheet = sheetInfo.sheets[0];
        console.log(`🎯 Onglet cible: "${targetSheet.title}"`);
        
        // 7. Insérer les dépenses
        const result = await insertExpenses(sheets, formattedExpenses, targetSheet.title);
        
        // 8. Résumé final
        console.log('\n🎉 SYNCHRONISATION TERMINÉE !');
        console.log('======================================================================');
        console.log(`📊 Résumé:`);
        console.log(`   • ${result.added} nouvelles dépenses ajoutées`);
        console.log(`   • ${result.skipped} dépenses déjà présentes (ignorées)`);
        console.log(`   • Total traité: ${formattedExpenses.length} dépenses Punchlines`);
        
        if (result.added > 0) {
            const totalAmount = formattedExpenses
                .slice(-result.added)
                .reduce((sum, expense) => sum + expense.amount, 0);
            console.log(`   • Montant total des nouvelles dépenses: ${totalAmount.toFixed(2)}€`);
            console.log(`\n💡 Nouvelles dépenses ajoutées à partir de la ligne ${result.startRow} !`);
        }
        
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

module.exports = { main, initializeAuth, insertExpenses };