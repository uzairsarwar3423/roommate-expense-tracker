# TODO List - Admin-Only Roommate Feature

## Backend Changes
- [x] Add `createUser` controller function in `userController.js`
- [x] Add `authorize('admin')` middleware to `POST /users` route in `userRoutes.js`

## Frontend Changes  
- [x] Update `Roommates.jsx` to conditionally show "Add Roommate" button only for admin users
- [x] Hide "Add Roommate" button in empty state for non-admin users
- [x] Update import to include `useAuthStore`
- [x] Add password field for new user creation
- [x] Add role selection only for admin users

## Testing
- [ ] Test backend: non-admin should get "Access denied" error
- [ ] Test backend: admin should be able to add roommate
- [ ] Test frontend: non-admin should not see "Add Roommate" button
- [ ] Test frontend: admin should see "Add Roommate" button

