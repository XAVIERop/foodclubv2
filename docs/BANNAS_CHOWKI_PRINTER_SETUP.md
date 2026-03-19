# Banna's Chowki Printer Configuration

## Configuration Summary

**Cafe:** Banna's Chowki  
**Account Email:** bannaschowki.foodclub@yahoo.com  
**Printer Name:** VEG  
**PrintNode Printer ID:** 75131716  
**PrintNode API Key:** `[ROTATED_SECRET_FROM_VAULT]` (Description: "bc")

## Usage

This printer configuration is used for:
- ✅ **VEG KOT** printing
- ✅ **NON-VEG KOT** printing  
- ✅ **Receipt** printing

All printing (both KOT and receipts) goes to the same printer: **VEG (ID: 75131716)**

## Setup Steps

### 1. Database Configuration

Run the SQL script to configure the printer in the database:

```sql
-- File: scripts/setup_bannas_chowki_printer.sql
```

This script:
- Finds Banna's Chowki cafe
- Deletes any existing printer configurations
- Inserts new configuration with:
  - Printer name: "VEG"
  - PrintNode printer ID: 75131716
  - Paper width: 80mm
  - Print density: 8
  - Auto-cut: enabled

### 2. Environment Variable Configuration

**Frontend (Vite):**
Set the following environment variable in `.env` or deployment environment:

```bash
VITE_BANNAS_CHOWKI_PRINTNODE_API_KEY=your-bannas-chowki-printnode-api-key
```

**Backend (Supabase Edge Function):**
Set the following environment variable in Supabase Edge Functions:

```bash
PRINTNODE_API_KEY_BANNAS_CHOWKI=your-bannas-chowki-printnode-api-key
```

## Verification

After running the SQL script, verify the configuration:

```sql
SELECT 
    c.name AS cafe_name,
    cpc.printer_name,
    cpc.printnode_printer_id,
    cpc.printer_type,
    cpc.connection_type,
    cpc.is_active,
    cpc.is_default
FROM public.cafe_printer_configs cpc
JOIN public.cafes c ON c.id = cpc.cafe_id
WHERE LOWER(c.name) LIKE '%banna%chowki%'
   OR LOWER(c.name) LIKE '%bannas%chowki%'
   OR c.slug = 'bannas-chowki';
```

Expected result:
- `cafe_name`: Banna's Chowki (or similar)
- `printer_name`: VEG
- `printnode_printer_id`: 75131716
- `is_active`: true
- `is_default`: true

## PrintNode Account Details

- **Account:** Bannas Chowki (bannaschowki.foodclub@yahoo.com)
- **Computer:** BANNA (ID: 702348)
- **Printer:** VEG (ID: 75131716)
- **API Key:** [ROTATED_SECRET_FROM_VAULT]

## Notes

- The same printer is used for both VEG and NON-VEG KOT orders
- The same printer is used for customer receipts
- The printer configuration is stored in `cafe_printer_configs` table
- The API key is stored in environment variables (not in database)











