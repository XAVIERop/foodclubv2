# 🧪 How to Use Vitest - Practical Guide

**Quick Reference for Testing in Food Club**

---

## 🚀 **Quick Commands**

```bash
# Run tests in watch mode (auto-rerun on file changes)
npm test

# Run tests once (for CI/CD)
npm run test:run

# Run tests with interactive UI
npm run test:ui

# Run tests with coverage report
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

---

## 📝 **Basic Test Example**

### **1. Create a Test File**

Create a test file next to your code:
- `myFunction.ts` → `myFunction.test.ts`
- Or in `__tests__/` folder

### **2. Write Your First Test**

```typescript
// src/utils/__tests__/myFunction.test.ts
import { describe, it, expect } from 'vitest';
import { myFunction } from '../myFunction';

describe('myFunction', () => {
  it('should return expected result', () => {
    const result = myFunction('input');
    expect(result).toBe('expected-output');
  });
});
```

### **3. Run the Test**

```bash
npm test
```

---

## 🎯 **Common Test Patterns**

### **Testing a Utility Function**

```typescript
import { describe, it, expect } from 'vitest';
import { formatPrice } from '../formatPrice';

describe('formatPrice', () => {
  it('should format price in INR', () => {
    expect(formatPrice(100)).toBe('₹100.00');
    expect(formatPrice(50.5)).toBe('₹50.50');
  });

  it('should handle zero', () => {
    expect(formatPrice(0)).toBe('₹0.00');
  });

  it('should handle negative numbers', () => {
    expect(formatPrice(-10)).toBe('-₹10.00');
  });
});
```

### **Testing a Service**

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { myService } from '../myService';

// Mock external dependencies
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(),
  },
}));

describe('MyService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should do something', async () => {
    const result = await myService.doSomething();
    expect(result).toBeDefined();
  });
});
```

### **Testing a React Component**

```typescript
import { render, screen } from '@/test-utils/render';
import userEvent from '@testing-library/user-event';
import { Button } from '@/components/ui/button';

describe('Button', () => {
  it('should render button text', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  it('should handle clicks', async () => {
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

## 🔧 **Vitest Features**

### **1. Watch Mode (Default)**

```bash
npm test
```

- Automatically reruns tests when files change
- Shows only changed tests
- Press `a` to run all tests
- Press `q` to quit

### **2. UI Mode**

```bash
npm run test:ui
```

- Opens browser with interactive test UI
- See test results visually
- Filter tests
- Debug tests

### **3. Coverage Report**

```bash
npm run test:coverage
```

- Shows which code is tested
- Generates HTML report in `coverage/` folder
- Open `coverage/index.html` in browser

---

## 📋 **Test Structure**

### **Basic Structure**

```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

describe('Feature Name', () => {
  beforeEach(() => {
    // Setup before each test
  });

  afterEach(() => {
    // Cleanup after each test
  });

  it('should do something specific', () => {
    // Arrange
    const input = 'test';
    
    // Act
    const result = myFunction(input);
    
    // Assert
    expect(result).toBe('expected');
  });
});
```

### **Grouping Tests**

```typescript
describe('MyService', () => {
  describe('method1', () => {
    it('should work in case 1', () => {});
    it('should work in case 2', () => {});
  });

  describe('method2', () => {
    it('should handle errors', () => {});
  });
});
```

---

## 🎨 **Common Assertions**

### **Basic Assertions**

```typescript
expect(value).toBe(expected);           // Exact equality
expect(value).toEqual(expected);        // Deep equality
expect(value).toBeTruthy();             // Truthy value
expect(value).toBeFalsy();              // Falsy value
expect(value).toBeNull();               // null
expect(value).toBeUndefined();          // undefined
```

### **String Assertions**

```typescript
expect(string).toContain('substring');
expect(string).toMatch(/regex/);
expect(string).toHaveLength(10);
```

### **Number Assertions**

```typescript
expect(number).toBeGreaterThan(5);
expect(number).toBeLessThan(10);
expect(number).toBeCloseTo(3.14, 2);
```

### **Array/Object Assertions**

```typescript
expect(array).toContain(item);
expect(array).toHaveLength(5);
expect(object).toHaveProperty('key');
expect(object).toMatchObject({ key: 'value' });
```

### **Async Assertions**

```typescript
await expect(promise).resolves.toBe(value);
await expect(promise).rejects.toThrow();
```

---

## 🧩 **Mocking**

### **Mock Functions**

```typescript
const mockFn = vi.fn();
mockFn('arg1', 'arg2');
expect(mockFn).toHaveBeenCalled();
expect(mockFn).toHaveBeenCalledWith('arg1', 'arg2');
expect(mockFn).toHaveBeenCalledTimes(1);
```

### **Mock Return Values**

```typescript
const mockFn = vi.fn();
mockFn.mockReturnValue('return value');
expect(mockFn()).toBe('return value');
```

### **Mock Async Functions**

```typescript
const mockAsyncFn = vi.fn();
mockAsyncFn.mockResolvedValue('async value');
const result = await mockAsyncFn();
expect(result).toBe('async value');
```

### **Mock Modules**

```typescript
// Mock entire module
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(),
  },
}));

// Mock specific function
vi.mock('../myModule', () => ({
  myFunction: vi.fn().mockReturnValue('mocked'),
}));
```

---

## 🎯 **Real Examples from Food Club**

### **Example 1: Testing Order Number Validation**

```typescript
// src/utils/__tests__/orderNumberGenerator.test.ts
import { describe, it, expect } from 'vitest';
import { isValidDailyOrderNumber } from '../orderNumberGenerator';

describe('isValidDailyOrderNumber', () => {
  it('should validate correct format', () => {
    expect(isValidDailyOrderNumber('CHA000001')).toBe(true);
    expect(isValidDailyOrderNumber('BAN000123')).toBe(true);
  });

  it('should reject invalid formats', () => {
    expect(isValidDailyOrderNumber('CHA00001')).toBe(false); // Too short
    expect(isValidDailyOrderNumber('ch000001')).toBe(false); // Lowercase
  });
});
```

### **Example 2: Testing Email Service**

```typescript
// src/services/__tests__/emailService.test.ts
import { describe, it, expect, vi } from 'vitest';
import { EmailService } from '../emailService';

// Mock fetch
global.fetch = vi.fn();

describe('EmailService', () => {
  it('should send email', async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ messageId: 'test-id' }),
    });

    const service = new EmailService();
    const result = await service.sendEmail({
      to: 'test@example.com',
      subject: 'Test',
      htmlContent: '<p>Test</p>',
    });

    expect(result.success).toBe(true);
  });
});
```

---

## 🐛 **Debugging Tests**

### **Run Single Test File**

```bash
npm test src/utils/__tests__/myFunction.test.ts
```

### **Run Tests Matching Pattern**

```bash
npm test -- -t "should format price"
```

### **Run Tests in Specific File**

```bash
npm test -- myFunction
```

### **Debug Mode**

```bash
npm test -- --inspect-brk
```

Then open Chrome DevTools at `chrome://inspect`

---

## 📊 **Coverage Reports**

### **View Coverage**

```bash
npm run test:coverage
```

### **Open HTML Report**

After running coverage:
```bash
open coverage/index.html  # macOS
# or
xdg-open coverage/index.html  # Linux
```

### **Coverage Thresholds**

Currently set to:
- Lines: 30%
- Functions: 30%
- Branches: 20%
- Statements: 30%

(Will increase as we add more tests)

---

## 💡 **Tips & Best Practices**

### **1. Test Naming**
```typescript
// Good: Describes what it does
it('should format price in INR currency', () => {});

// Bad: Too vague
it('works', () => {});
```

### **2. One Assertion Per Test (When Possible)**
```typescript
// Good: Clear, focused
it('should return formatted price', () => {
  expect(formatPrice(100)).toBe('₹100.00');
});

// Less ideal: Multiple concerns
it('should format and validate', () => {
  expect(formatPrice(100)).toBe('₹100.00');
  expect(validatePrice(100)).toBe(true);
});
```

### **3. Use Descriptive Test Names**
```typescript
describe('formatPrice', () => {
  it('should format price in INR', () => {});
  it('should handle zero', () => {});
  it('should handle negative numbers', () => {});
  it('should round to 2 decimal places', () => {});
});
```

### **4. Clean Up After Tests**
```typescript
afterEach(() => {
  vi.clearAllMocks();
  // Clean up any side effects
});
```

---

## 🎓 **Learning Path**

1. **Start Simple**: Test utility functions
2. **Add Service Tests**: Test business logic
3. **Component Tests**: Test UI components
4. **Integration Tests**: Test full flows

---

## 📚 **Resources**

- **Vitest Docs**: https://vitest.dev/
- **Testing Library**: https://testing-library.com/
- **Vitest UI**: Run `npm run test:ui` to see interactive UI

---

## ✅ **Quick Checklist**

- [ ] Run `npm test` to see tests run
- [ ] Try `npm run test:ui` for interactive UI
- [ ] Write a simple test for a utility function
- [ ] Check coverage with `npm run test:coverage`
- [ ] Read existing tests to learn patterns

---

**Ready to start testing!** 🚀









