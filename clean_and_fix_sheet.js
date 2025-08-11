#!/usr/bin/env node
/**
 * Script de nettoyage du Google Sheet pour enlever les doublons et ajouter les totaux
 */

const { google } = require('googleapis');
const fs = require('fs');
const { 
    parseBankData, 
    findLatestBankExport 
} = require('./parse_bank_data.js');
const { 
    groupTransactionsByExpenseAndMonth, 
    convertToSheetRows 
} = require('./sync_business_v2.js');

// Configuration
const SHEET_ID = '1gnDuJBqELTbedXch9QMLh8NmJo7SvgWsjG_Z-kkbew0';
const SERVICE_ACCOUNT_FILE = '/Users/harry/Downloads/harry-jmg-5dcfc4e1e651.json';

async function initializeAuth() {
    const serviceAccount = JSON.parse(fs.readFileSync(SERVICE_ACCOUNT_FILE, 'utf8'));
    const auth = new google.auth.GoogleAuth({
        credentials: serviceAccount,
        scopes: ['https://www.googleapis.com/auth/spreadsheets']
    });
    return google.sheets({ version: 'v4', auth });
}

async function cleanAndFixSheet() {
    try {
        console.log('🧹 NETTOYAGE ET RÉPARATION DU GOOGLE SHEET');
        console.log('==========================================');
        
        // 1. Initialiser Google Sheets
        const sheets = await initializeAuth();
        
        // 2. Régénérer les données correctes depuis le CSV
        const csvFilePath = findLatestBankExport('.');
        const transactions = parseBankData(csvFilePath);
        const groupedData = groupTransactionsByExpenseAndMonth(transactions);
        const expenseRows = convertToSheetRows(groupedData);
        
        console.log(`📊 ${expenseRows.length} dépenses à insérer`);
        
        // 3. Effacer toutes les lignes de données (garder seulement l'en-tête)
        console.log('🗑️  Effacement des données existantes...');
        
        // Effacer de la ligne 4 à la ligne 50 (large pour être sûr)
        await sheets.spreadsheets.values.clear({
            spreadsheetId: SHEET_ID,
            range: 'A4:M50'
        });
        
        // 4. Insérer les données propres
        console.log('📝 Insertion des données nettoyées...');
        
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
        
        // 5. Ajouter la ligne de total avec formules
        const totalRow = 4 + values.length;
        console.log(`📊 Ajout de la ligne TOTAL JMG à la ligne ${totalRow}...`);
        
        // Créer la ligne de total avec les formules SUM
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
        
        // 6. Résumé
        console.log('\\n✅ NETTOYAGE TERMINÉ !');
        console.log('======================');
        console.log(`📊 ${expenseRows.length} dépenses insérées (sans doublons)`);
        console.log(`📍 Ligne de total: ligne ${totalRow}`);
        console.log(`📋 Plage des données: ${dataRange}`);
        
        // Afficher les dépenses insérées
        console.log('\\n💼 Dépenses dans le sheet:');
        expenseRows.forEach((row, index) => {
            console.log(`   Ligne ${4 + index}: ${row.expenseName} - Total: ${row.total.toFixed(2)}€`);
        });
        
        const totalAmount = expenseRows.reduce((sum, row) => sum + row.total, 0);
        console.log(`\\n💰 Montant total: ${totalAmount.toFixed(2)}€`);
        
    } catch (error) {
        console.error('❌ Erreur:', error.message);
        throw error;
    }
}

// Exécuter le script
cleanAndFixSheet();