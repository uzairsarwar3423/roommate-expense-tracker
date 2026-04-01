# Fix API Endpoint Issues

## Issues Identified:
1. Frontend calls `/dashboard/stats` but backend only has `/dashboard` endpoint
2. Frontend calls `/users/undefined` - missing ID being passed

## Fixes Applied:
- [x] Update dashboardStore.js to call `/dashboard` instead of `/dashboard/stats`
- [x] Add guard in Settings.jsx to prevent `/users/undefined` when user._id is undefined
- [ ] Test the fixes

## Changes Made:

### 1. dashboardStore.js
- Changed API call from `/dashboard/stats` to `/dashboard`
- Fixed response.data.data access pattern (backend wraps response in `data` property)

### 2. Settings.jsx
- Added null check for `user?._id` before calling `deleteUser(user._id)`
- Shows error message if user ID is undefined instead of making invalid API call

