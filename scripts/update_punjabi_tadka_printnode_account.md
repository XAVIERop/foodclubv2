# Update Punjabi Tadka & Munch Box PrintNode Account

## Changes Made

✅ **Code Updated:**
- Updated printer ID from `74760016` to `75100938` in:
  - `src/services/unifiedPrintService.ts` (4 occurrences)
  - `src/hooks/usePrintNode.tsx` (4 occurrences)
  - `src/services/cafeSpecificPrintService.ts` (1 occurrence)

## Required Action: Update Environment Variable

**You need to update the environment variable in Vercel:**

1. Go to your Vercel project settings
2. Navigate to **Environment Variables**
3. Find: `VITE_PUNJABI_TADKA_PRINTNODE_API_KEY`
4. Update the value from:
   ```
   [OLD_KEY_REDACTED]
   ```
   to:
   ```
   [ROTATED_SECRET_FROM_VAULT]
   ```
5. **Redeploy** your application for the changes to take effect

## New Account Details

- **Email:** `tadka.foodclub@gmail.com`
- **API Key:** `[ROTATED_SECRET_FROM_VAULT]`
- **Printer:** `POS-X Thermal Printer #1 – 75100938`

## Cafes Affected

- ✅ Punjabi Tadka Cafe
- ✅ Munch Box Cafe

Both cafes will now use the new PrintNode account and printer for:
- KOT printing
- Receipt printing

## Verification

After deployment, test printing from both cafes to ensure:
1. KOT prints correctly
2. Receipt prints correctly
3. Both print to the correct printer (75100938)

