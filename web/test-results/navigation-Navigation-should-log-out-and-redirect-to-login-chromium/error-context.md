# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: navigation.spec.ts >> Navigation >> should log out and redirect to login
- Location: e2e/navigation.spec.ts:109:3

# Error details

```
Error: locator.click: Target page, context or browser has been closed
Call log:
  - waiting for getByText('Cerrar sesion')

```

```
Error: browserContext.close: Target page, context or browser has been closed
```