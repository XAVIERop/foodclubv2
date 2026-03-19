# 🧪 Testing Guide - Food Club

**Last Updated:** January 2025

---

## 🚀 **Quick Start**

```bash
# Run all tests
npm test

# Run tests once (for CI)
npm run test:run

# Run with coverage report
npm run test:coverage

# Run with UI (interactive)
npm run test:ui

# Watch mode (auto-rerun on changes)
npm run test:watch
```

---

## 📁 **Test Structure**

```
src/
  __tests__/              # Alternative test location
  utils/
    __tests__/           # Utility function tests
      orderNumberGenerator.test.ts
  services/
    __tests__/           # Service tests
      emailService.test.ts
  components/
    __tests__/           # Component tests (to be added)
  test-utils/            # Test utilities
    setup.ts            # Global test setup
    render.tsx           # Custom render with providers
    mocks.ts             # Mock utilities
```

---

## ✍️ **Writing Tests**

### **Service Test Example**

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { myService } from '../myService';

describe('MyService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should do something', async () => {
    const result = await myService.doSomething();
    expect(result).toBe(expected);
  });
});
```

### **Component Test Example**

```typescript
import { render, screen } from '@/test-utils/render';
import { Button } from '@/components/ui/button';
import userEvent from '@testing-library/user-event';

describe('Button', () => {
  it('should render and handle clicks', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    
    render(<Button onClick={handleClick}>Click me</Button>);
    
    const button = screen.getByText('Click me');
    expect(button).toBeInTheDocument();
    
    await user.click(button);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
```

### **Utility Test Example**

```typescript
import { describe, it, expect } from 'vitest';
import { myUtility } from '../myUtility';

describe('myUtility', () => {
  it('should format correctly', () => {
    const result = myUtility('input');
    expect(result).toBe('expected-output');
  });
});
```

---

## 🎯 **Test Coverage Goals**

- **Overall:** 60%+
- **Services:** 80%+
- **Utilities:** 70%+
- **Components:** 50%+

---

## 🔧 **Test Utilities**

### **Custom Render**
Use `render` from `@/test-utils/render` instead of `@testing-library/react`:
- Includes all providers (Auth, Cart, Location, QueryClient)
- Automatically sets up routing
- Ready for component testing

### **Mocks**
Available in `@/test-utils/mocks`:
- `createMockSupabaseClient()` - Mock Supabase
- `createMockFetch()` - Mock fetch API
- `createMockLocalStorage()` - Mock localStorage
- `createMockSessionStorage()` - Mock sessionStorage

---

## 📊 **Current Test Status**

✅ **13 tests passing**
- Order number utilities: 6 tests
- Email service: 7 tests

---

## 🎯 **Next Tests to Add**

### **Priority 1: Critical Services**
- [ ] PhonePe service tests
- [ ] Payment transaction tests
- [ ] Order service tests
- [ ] Cart service tests

### **Priority 2: Utilities**
- [ ] Price calculation tests
- [ ] Date formatting tests
- [ ] Address formatting tests
- [ ] Validation tests

### **Priority 3: Components**
- [ ] Button component
- [ ] Form components
- [ ] Card components
- [ ] Navigation components

---

## 🐛 **Debugging Tests**

### **Run Single Test File**
```bash
npm test src/services/__tests__/emailService.test.ts
```

### **Run Tests Matching Pattern**
```bash
npm test -- -t "should send email"
```

### **Debug Mode**
```bash
npm test -- --inspect-brk
```

---

## 📝 **Best Practices**

1. **Test Behavior, Not Implementation**
   - Test what the code does, not how it does it
   - Focus on user-facing behavior

2. **Keep Tests Simple**
   - One assertion per test (when possible)
   - Clear test names
   - Arrange-Act-Assert pattern

3. **Mock External Dependencies**
   - Mock API calls
   - Mock external services
   - Use test doubles

4. **Test Edge Cases**
   - Empty inputs
   - Invalid inputs
   - Error conditions
   - Boundary values

5. **Maintain Test Data**
   - Use fixtures for complex data
   - Keep test data realistic
   - Clean up after tests

---

## 🔗 **Resources**

- [Vitest Docs](https://vitest.dev/)
- [Testing Library](https://testing-library.com/)
- [React Testing Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)

---

**Status:** ✅ Foundation Complete, Ready for Expansion
