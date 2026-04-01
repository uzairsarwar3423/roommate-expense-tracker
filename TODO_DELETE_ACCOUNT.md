# Delete Account Functionality Implementation

## Plan

### Step 1: Backend - Add self-delete endpoint
- [x] Add `deleteAccount` function in `backend/controllers/authController.js`
  - Requires password confirmation for security
  - Deletes all associated data (expenses, settlements)
  - Deletes the user account

- [x] Add `DELETE /api/auth/delete-account` route in `backend/routes/authRoutes.js`

### Step 2: Frontend - Update authStore
- [x] Add `deleteAccount` action in `Hostel-Expense-Tracker/src/store/authStore.js`
  - Calls the new self-delete endpoint
  - Clears auth state on success

### Step 3: Frontend - Update Settings.jsx
- [x] Add password confirmation modal before deletion
- [x] Show proper error/success messages
- [x] Redirect to login page after deletion

### Step 4: Testing
- [ ] Test delete account flow
- [ ] Verify all associated data is deleted
- [ ] Verify user is logged out

## Notes
- The existing "Delete Account" button in Settings.jsx uses admin-only endpoint
- New implementation will allow users to delete their own account with password confirmation
- Users will be logged out after account deletion


