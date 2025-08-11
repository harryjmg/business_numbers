# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **Node.js automation system** for extracting business expenses from bank export files and synchronizing them to Google Sheets. The system intelligently filters business expenses for the "Punchlines" activity vs other personal/business activities.

## 🚀 Quick Start

**Main command**: `./sync_business.sh` - Processes bank export and updates Google Sheet

This single command:
- ✅ Reads bank export file (CSV/Excel format)
- ✅ Filters business expenses related to Punchlines activity
- ✅ Updates Google Sheet "Business Number - Punchlines" column B
- ✅ Shows summary of expenses added/updated

## Architecture

### Core Files
1. **`sync_business.js`** - Main orchestration script
2. **`parse_bank_data.js`** - Bank data parsing and filtering module
3. **`sync_business.sh`** - Simple bash wrapper

### Key Features
- **Smart filtering**: Distinguishes Punchlines business expenses from other activities
- **Flexible input**: Supports various bank export formats (CSV, Excel)
- **Google Sheets integration**: Updates column B with filtered expenses
- **Duplicate detection**: Avoids adding the same expense twice

## Dependencies
```bash
npm install googleapis
```

## Authentication & Configuration

- **Google Sheets**: Service account JSON at `/Users/harry/Downloads/harry-jmg-5dcfc4e1e651.json`
- **Target Sheet**: `1gnDuJBqELTbedXch9QMLh8NmJo7SvgWsjG_Z-kkbew0`
- **Target Column**: Column B (expenses)

## Bank Data Processing

The system needs to:
1. **Read** bank export files
2. **Filter** transactions related to Punchlines business
3. **Exclude** personal expenses and other business activities
4. **Format** expenses for Google Sheets insertion

## Filtering Logic

The main challenge is distinguishing:
- ✅ **Punchlines business expenses** (to include)
- ❌ **Other business activities** (to exclude) 
- ❌ **Personal expenses** (to exclude)

Filtering criteria will be based on:
- Transaction descriptions/labels
- Merchant names
- Amount patterns
- Transaction categories (if available)

## 🔧 Troubleshooting

- **Authentication errors**: Check if service account JSON file is accessible
- **No expenses found**: Review filtering criteria in `parse_bank_data.js`
- **Duplicate entries**: System should detect and skip existing entries
- **Format issues**: Verify bank export file format and structure