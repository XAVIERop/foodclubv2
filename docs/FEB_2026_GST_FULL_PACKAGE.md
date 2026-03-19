# February 2026 GST Submission Package (FoodClub)

This package is aligned to your confirmed finance rule:

- Bill only off-campus delivery business.
- Platform revenue basis is commission/service amount (not full GMV).
- POS/software value can be shown separately (outside this delivery commission invoice set).

## 1) Locked Extraction Rules

- Period: February 2026 in IST (`2026-02-01 00:00` to `2026-03-01 00:00` IST)
- Order scope:
  - `status = 'completed'`
  - cafe `location_scope = 'off_campus'`
  - delivery only (`order_type = 'delivery'` OR `delivery_block::text = 'OFF_CAMPUS'`)
- Invoice taxable base: `commission_amount`

Reference SQL bundle:

- `scripts/feb_2026_gst_offcampus_delivery.sql`

## 2) SQL Outputs Included

The SQL bundle provides:

1. Filter count check
2. Cafe-wise summary
3. Line-item register
4. Integrity checks:
   - zero-commission count
   - status mix
   - duplicate order numbers
5. Invoice-ready cafe summary with configurable GST mode

## 3) Invoice Math (Configurable Tax Split)

Use commission/service value as taxable amount:

- `taxable_value = sum(commission_amount)` by cafe for month
- `total_gst = taxable_value * gst_rate / 100`
- `invoice_total = taxable_value + total_gst`

Tax split mode:

- `INTRA`: CGST+SGST split equally
- `INTER`: IGST full amount
- `AUTO`: keep IGST filled for now, accountant can split later per state mapping

Recommended default:

- GST Rate = `18%` for platform service/commission invoicing
- GST Mode = `AUTO` until billing-state mapping is frozen

## 4) Sales Register Mapping (Accounting Import Friendly)

Create/import a sales register with these columns:

1. `invoice_number` (unique)
2. `invoice_date`
3. `period_month` (e.g. `2026-02`)
4. `customer_name` (cafe name)
5. `customer_gstin` (cafe GSTIN if available)
6. `place_of_supply_state_code` (for GST split)
7. `service_description` (`Delivery marketplace commission - Feb 2026`)
8. `delivery_orders_count`
9. `taxable_value` (commission sum)
10. `gst_rate_percent`
11. `cgst_amount`
12. `sgst_amount`
13. `igst_amount`
14. `invoice_total`
15. `reference_note` (optional: order range/count)

Optional audit columns:

- `cafe_id`
- `order_ids_csv` (if your accounting import supports long text)
- `extraction_run_timestamp`

## 5) BizFoc Submission Checklist

Use this order to avoid rejection/delays:

1. Run SQL from `scripts/feb_2026_gst_offcampus_delivery.sql`
2. Validate integrity checks:
   - no unexpected non-completed statuses in final set
   - no duplicate order numbers in final set
   - review zero-commission orders (keep only if intentional)
3. Freeze cafe-wise taxable values (commission base)
4. Generate sales invoices in accounting software
5. Export software-native Sales Register in accepted format
6. Attach/prepare Purchase Register for Feb separately
7. Upload final files to BizFoc form before deadline
8. Save reconciliation snapshot:
   - DB taxable total vs accounting taxable total
   - DB GST total vs accounting GST total

## 6) Final Reconciliation Controls

Before upload, ensure:

- Sum of invoice taxable values = sum of SQL taxable values
- Sum of invoice GST = tax computed at selected split mode/rate
- Invoice count = number of cafes billed
- Any exception log exists for:
  - missing cafe GSTIN
  - zero commission rows
  - manual adjustments

## 7) What This Package Excludes

- Non-delivery order types
- On-campus/GHS orders
- Non-completed statuses
- Full GMV as taxable revenue for FoodClub service invoice

