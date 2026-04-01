# Fix Import Paths in Pages

## Issues Found:
1. `../common/` should be `../components/common/`
2. `../../store/` should be `../store/` (pages are directly under `src/`)
3. `../../utils/` should be `../utils/`
4. `../expenses/` should be `../components/expenses/`

## Files to Fix:

### 1. Login.jsx
- [ ] `../common/Button` → `../components/common/Button`
- [ ] `../common/Input` → `../components/common/Input`
- [ ] `../common/Card` → `../components/common/Card`

### 2. Register.jsx
- [ ] `../../store/index.js` → `../store/index.js`
- [ ] `../common/Button.jsx` → `../components/common/Button.jsx`
- [ ] `../common/Input.jsx` → `../components/common/Input.jsx`
- [ ] `../common/Card.jsx` → `../components/common/Card.jsx`

### 3. Dashboard.jsx
- [ ] `../../store/index.js` → `../store/index.js`
- [ ] `../../utils/helpers.js` → `../utils/helpers.js`
- [ ] `../common/Card.jsx` → `../components/common/Card.jsx`
- [ ] `../common/Button.jsx` → `../components/common/Button.jsx`

### 4. ExpenseList.jsx
- [ ] `../../store/index.js` → `../store/index.js`
- [ ] `../../utils/helpers.js` → `../utils/helpers.js`
- [ ] `../common/Card` → `../components/common/Card`
- [ ] `../common/Button` → `../components/common/Button`
- [ ] `../common/Input` → `../components/common/Input`
- [ ] `../common/Badge` → `../components/common/Badge`
- [ ] `../common/Modal` → `../components/common/Modal`
- [ ] `../expenses/ExpenseCard` → `../components/expenses/ExpenseCard`
- [ ] `../expenses/ExpenseForm` → `../components/expenses/ExpenseForm`

### 5. Roommates.jsx
- [ ] `../../store/index.js` → `../store/index.js`
- [ ] `../common/Card.jsx` → `../components/common/Card.jsx`
- [ ] `../common/Button.jsx` → `../components/common/Button.jsx`
- [ ] `../common/Input.jsx` → `../components/common/Input.jsx`
- [ ] `../common/Modal.jsx` → `../components/common/Modal.jsx`
- [ ] `../common/Badge.jsx` → `../components/common/Badge.jsx`

### 6. Settlements.jsx
- [ ] `../../store/index.js` → `../store/index.js`
- [ ] `../common/Card.jsx` → `../components/common/Card.jsx`
- [ ] `../common/Button.jsx` → `../components/common/Button.jsx`
- [ ] `../common/Input.jsx` → `../components/common/Input.jsx`
- [ ] `../common/Modal.jsx` → `../components/common/Modal.jsx`
- [ ] `../common/Badge.jsx` → `../components/common/Badge.jsx`

### 7. Reports.jsx
- [ ] `../../store/index.js` → `../store/index.js`
- [ ] `../common/Card.jsx` → `../components/common/Card.jsx`
- [ ] `../common/Button.jsx` → `../components/common/Button.jsx`

### 8. Settings.jsx
- [ ] `../common/Card.jsx` → `../components/common/Card.jsx`
- [ ] `../common/Button.jsx` → `../components/common/Button.jsx`
- [ ] `../common/Input.jsx` → `../components/common/Input.jsx`
- [ ] `../common/Badge.jsx` → `../components/common/Badge.jsx`

## Progress:
- [ ] Login.jsx fixed
- [ ] Register.jsx fixed
- [ ] Dashboard.jsx fixed
- [ ] ExpenseList.jsx fixed
- [ ] Roommates.jsx fixed
- [ ] Settlements.jsx fixed
- [ ] Reports.jsx fixed
- [ ] Settings.jsx fixed

