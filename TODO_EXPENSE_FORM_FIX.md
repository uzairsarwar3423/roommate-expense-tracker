# Expense Form Fix Plan

## Issues Identified

1. **User Store Data Access Issue** - `fetchUsers` uses wrong response path (`response.data.data` vs `response.data`)
2. **Race Condition** - Form validates before users are loaded from API
3. **Missing `createdBy` field** - Not sent in form submission
4. **Validation issues** - Participants auto-selection may fail due to timing
5. **Error Handling** - Complex logic in expenseStore may not handle all response formats

## Fix Plan

### Step 1: Fix userStore.js
- Fix `fetchUsers` response path to handle both formats correctly

### Step 2: Fix ExpenseForm.jsx
- Add proper loading state management
- Add `createdBy` field from authStore to expense submission
- Fix participants auto-selection logic
- Improve validation status computation

### Step 3: Fix expenseStore.js
- Improve error handling in `createExpense`

### Step 4: Verify authStore
- Ensure getCurrentUser is available for createdBy

## Implementation Steps

- [x] 1. Fix userStore.js - correct response path for fetchUsers
- [x] 2. Fix ExpenseForm.jsx - add authStore, loading states, createdBy
- [x] 3. Fix expenseStore.js - improve error handling
- [x] 4. Add getCurrentUser to authStore for fresh user data

## Summary of Changes

### userStore.js
- Added debug logging for fetchUsers
- Fixed response path handling to support multiple response formats

### ExpenseForm.jsx
- Added useAuthStore import for currentUser
- Added hasFetchedUsers state to track user loading
- Added useEffect to fetch users on mount with async/await
- Added useEffect to ensure current user is available
- Updated validationStatus to show proper loading state
- Added `createdBy` field to expense submission data

### expenseStore.js
- Added success logging for createExpense
- Improved response data handling

### authStore.js
- Added `getCurrentUser` method for fetching fresh user data

