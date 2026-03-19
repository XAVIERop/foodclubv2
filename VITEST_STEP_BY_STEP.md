# 🧪 Vitest - Step-by-Step Tutorial

**Follow along and learn how to use Vitest in Food Club**

---

## 📋 **Step 1: Understanding What We Have**

### **What's Already Set Up:**
✅ Vitest installed  
✅ Test configuration ready  
✅ Test utilities created  
✅ 13 tests already passing  

### **Test Files Location:**
- `src/utils/__tests__/` - Utility tests
- `src/services/__tests__/` - Service tests
- `src/components/__tests__/` - Component tests (to be added)

---

## 🎯 **Step 2: Your First Test (Hands-On)**

Let's create a simple test together. We'll test a price formatting function.

### **2.1: Create the Function First**

Create `src/utils/formatPrice.ts`:

```typescript
/**
 * Format price in Indian Rupees
 */
export function formatPrice(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(amount);
}
```

### **2.2: Create the Test File**

Create `src/utils/__tests__/formatPrice.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { formatPrice } from '../formatPrice';

describe('formatPrice', () => {
  it('should format price in INR currency', () => {
    const result = formatPrice(100);
    expect(result).toBe('₹100.00');
  });

  it('should format decimal prices correctly', () => {
    expect(formatPrice(50.5)).toBe('₹50.50');
    expect(formatPrice(99.99)).toBe('₹99.99');
  });

  it('should handle zero', () => {
    expect(formatPrice(0)).toBe('₹0.00');
  });

  it('should handle large numbers', () => {
    expect(formatPrice(1000)).toBe('₹1,000.00');
    expect(formatPrice(100000)).toBe('₹1,00,000.00');
  });
});
```

### **2.3: Run the Test**

Open terminal and run:
```bash
npm test
```

You should see:
- ✅ Tests running
- ✅ Results showing pass/fail
- ✅ Watch mode active (auto-reruns on changes)

---

## 🎨 **Step 3: Understanding Test Structure**

### **Basic Test Structure:**

```typescript
import { describe, it, expect } from 'vitest';

describe('Feature Name', () => {
  it('should do something specific', () => {
    // Arrange: Set up test data
    const input = 'test';
    
    // Act: Call the function
    const result = myFunction(input);
    
    // Assert: Check the result
    expect(result).toBe('expected');
  });
});
```

### **Key Parts:**

1. **`describe`** - Groups related tests together
2. **`it`** - Individual test case
3. **`expect`** - Makes assertions about values

---

## 🔍 **Step 4: Running Tests - Different Modes**

### **Mode 1: Watch Mode (Default)**
```bash
npm test
```
- ✅ Auto-reruns when files change
- ✅ Shows only changed tests
- ✅ Fast feedback
- Press `q` to quit

### **Mode 2: Interactive UI**
```bash
npm run test:ui
```
- ✅ Opens browser with visual UI
- ✅ See all tests at once
- ✅ Filter and search tests
- ✅ Debug tests visually

### **Mode 3: Single Run**
```bash
npm run test:run
```
- ✅ Runs all tests once
- ✅ Good for CI/CD
- ✅ Shows final summary

### **Mode 4: With Coverage**
```bash
npm run test:coverage
```
- ✅ Shows what code is tested
- ✅ Generates HTML report
- ✅ See coverage percentages

---

## 📝 **Step 5: Writing Different Types of Tests**

### **Type 1: Testing Simple Functions**

```typescript
// src/utils/__tests__/calculateTotal.test.ts
import { describe, it, expect } from 'vitest';
import { calculateTotal } from '../calculateTotal';

describe('calculateTotal', () => {
  it('should add items correctly', () => {
    const items = [
      { price: 100, quantity: 2 },
      { price: 50, quantity: 1 },
    ];
    expect(calculateTotal(items)).toBe(250);
  });

  it('should handle empty array', () => {
    expect(calculateTotal([])).toBe(0);
  });
});
```

### **Type 2: Testing Services (with Mocks)**

```typescript
// src/services/__tests__/myService.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { myService } from '../myService';

// Mock external dependencies
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn().mockResolvedValue({
        data: [{ id: 1, name: 'Test' }],
        error: null,
      }),
    })),
  },
}));

describe('MyService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch data', async () => {
    const result = await myService.getData();
    expect(result).toBeDefined();
    expect(result.length).toBeGreaterThan(0);
  });
});
```

### **Type 3: Testing React Components**

```typescript
// src/components/__tests__/Button.test.tsx
import { render, screen } from '@/test-utils/render';
import userEvent from '@testing-library/user-event';
import { Button } from '@/components/ui/button';

describe('Button', () => {
  it('should render button text', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  it('should call onClick when clicked', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    
    render(<Button onClick={handleClick}>Click me</Button>);
    
    const button = screen.getByText('Click me');
    await user.click(button);
    
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
```

---

## 🎯 **Step 6: Common Assertions You'll Use**

### **Equality Checks**
```typescript
expect(value).toBe(5);              // Exact match
expect(value).toEqual({ a: 1 });     // Deep equality
expect(value).not.toBe(5);          // Not equal
```

### **Truthiness**
```typescript
expect(value).toBeTruthy();         // Any truthy value
expect(value).toBeFalsy();          // Any falsy value
expect(value).toBeNull();           // Exactly null
expect(value).toBeUndefined();      // Exactly undefined
```

### **Strings**
```typescript
expect(string).toContain('substring');
expect(string).toMatch(/regex/);
expect(string).toHaveLength(10);
```

### **Numbers**
```typescript
expect(number).toBeGreaterThan(5);
expect(number).toBeLessThan(10);
expect(number).toBeCloseTo(3.14, 2);
```

### **Arrays**
```typescript
expect(array).toContain(item);
expect(array).toHaveLength(5);
expect(array).toEqual([1, 2, 3]);
```

### **Functions (Mocks)**
```typescript
expect(mockFn).toHaveBeenCalled();
expect(mockFn).toHaveBeenCalledWith('arg');
expect(mockFn).toHaveBeenCalledTimes(2);
```

---

## 🧩 **Step 7: Mocking (Making Tests Independent)**

### **Why Mock?**
- Tests should be fast
- Tests should be independent
- Don't call real APIs in tests

### **Mock a Function**
```typescript
const mockFn = vi.fn();
mockFn('arg1');
expect(mockFn).toHaveBeenCalledWith('arg1');
```

### **Mock Return Value**
```typescript
const mockFn = vi.fn();
mockFn.mockReturnValue('returned value');
expect(mockFn()).toBe('returned value');
```

### **Mock Async Function**
```typescript
const mockAsyncFn = vi.fn();
mockAsyncFn.mockResolvedValue('async result');
const result = await mockAsyncFn();
expect(result).toBe('async result');
```

### **Mock a Module**
```typescript
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(),
  },
}));
```

---

## 🐛 **Step 8: Debugging Tests**

### **Run Single Test File**
```bash
npm test src/utils/__tests__/formatPrice.test.ts
```

### **Run Tests Matching Pattern**
```bash
npm test -- -t "formatPrice"
```

### **Run Only Failed Tests**
```bash
npm test -- --reporter=verbose
```

### **See More Details**
```bash
npm test -- --reporter=verbose
```

---

## 📊 **Step 9: Understanding Test Output**

### **When Tests Pass:**
```
✓ formatPrice (4 tests) 12ms
  ✓ should format price in INR currency
  ✓ should format decimal prices correctly
  ✓ should handle zero
  ✓ should handle large numbers
```

### **When Tests Fail:**
```
✗ formatPrice (1 failed | 3 passed) 15ms
  ✗ should format price in INR currency
    Expected: "₹100.00"
    Received: "₹100"
    
    ❯ src/utils/__tests__/formatPrice.test.ts:6:23
```

---

## ✅ **Step 10: Practice Exercise**

Let's create a real test for your codebase:

### **Exercise: Test a Price Calculation**

1. **Create the function** (`src/utils/calculateOrderTotal.ts`):
```typescript
export function calculateOrderTotal(
  items: Array<{ price: number; quantity: number }>,
  deliveryCharge: number = 0,
  discount: number = 0
): number {
  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  return subtotal + deliveryCharge - discount;
}
```

2. **Create the test** (`src/utils/__tests__/calculateOrderTotal.test.ts`):
```typescript
import { describe, it, expect } from 'vitest';
import { calculateOrderTotal } from '../calculateOrderTotal';

describe('calculateOrderTotal', () => {
  it('should calculate total with items only', () => {
    const items = [
      { price: 100, quantity: 2 },
      { price: 50, quantity: 1 },
    ];
    expect(calculateOrderTotal(items)).toBe(250);
  });

  it('should include delivery charge', () => {
    const items = [{ price: 100, quantity: 1 }];
    expect(calculateOrderTotal(items, 10)).toBe(110);
  });

  it('should apply discount', () => {
    const items = [{ price: 100, quantity: 1 }];
    expect(calculateOrderTotal(items, 10, 20)).toBe(90);
  });

  it('should handle empty items', () => {
    expect(calculateOrderTotal([])).toBe(0);
  });
});
```

3. **Run the test:**
```bash
npm test
```

4. **See it pass!** ✅

---

## 🎓 **Step 11: Next Steps**

### **What to Test Next:**

1. **More Utilities:**
   - Price calculations
   - Date formatting
   - Address formatting

2. **Services:**
   - PhonePe service
   - Payment service
   - Order service

3. **Components:**
   - Button
   - Forms
   - Cards

---

## 💡 **Pro Tips**

1. **Start Small**: Test one function at a time
2. **Test Behavior**: Test what it does, not how
3. **Keep Tests Simple**: One assertion per test when possible
4. **Use Descriptive Names**: Test names should explain what they test
5. **Mock External Dependencies**: Don't call real APIs
6. **Run Tests Often**: Catch bugs early

---

## 🚀 **Quick Reference**

```bash
# Commands
npm test              # Watch mode
npm run test:ui       # Interactive UI
npm run test:run      # Run once
npm run test:coverage # Coverage report

# Test Structure
describe('Feature', () => {
  it('should do something', () => {
    expect(result).toBe(expected);
  });
});

# Common Assertions
expect(value).toBe(expected);
expect(value).toContain('text');
expect(array).toHaveLength(5);
expect(mockFn).toHaveBeenCalled();
```

---

**Ready to start testing!** 🎉

Try creating the `formatPrice` test above and run it to see Vitest in action!









