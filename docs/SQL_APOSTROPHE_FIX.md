# 🔧 SQL Apostrophe Fix

## ⚠️ **Error**

```
ERROR: syntax error at or near "s" 
LINE 3: WHERE name = 'Banna's Chowki' ^
```

## ✅ **Solution**

In SQL, apostrophes in strings must be **escaped by doubling them**.

### **Wrong:**
```sql
WHERE name = 'Banna's Chowki'  -- ❌ Syntax error
```

### **Correct:**
```sql
WHERE name = 'Banna''s Chowki'  -- ✅ Two single quotes
```

---

## 📝 **How to Escape Apostrophes**

| Original Text | SQL String |
|--------------|------------|
| `Banna's Chowki` | `'Banna''s Chowki'` |
| `Koko'ro` | `'Koko''ro'` |
| `Let's Go Live` | `'Let''s Go Live'` |
| `STARDOM Café & Lounge` | `'STARDOM Café & Lounge'` (no apostrophe, no escape needed) |

---

## 🔧 **Fixed Query**

```sql
UPDATE public.cafes
SET 
  latitude = 26.838836967292668, 
  longitude = 75.56421833331105
WHERE name = 'Banna''s Chowki'  -- Two single quotes!
  AND location_scope = 'off_campus';
```

---

## 📋 **For All Off-Campus Cafes**

When updating cafes with apostrophes, remember to escape:

```sql
-- Banna's Chowki
WHERE name = 'Banna''s Chowki'

-- Koko'ro  
WHERE name = 'Koko''ro'

-- Let's Go Live
WHERE name = 'Let''s Go Live'
```

---

**Use two single quotes (`''`) instead of one (`'`) for apostrophes!**


