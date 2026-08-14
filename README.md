# MajiResolve

React + PHP classroom system for community water incident reporting (SDG 6).

This repository is set up so a lecturer can clone it, run it on XAMPP, and mark the full resident → officer → technician workflow.

## Run locally (XAMPP)

1. Copy this folder to `C:\xampp\htdocs\MajiResolve`.
2. Start **Apache** and **MySQL** in XAMPP.
3. In phpMyAdmin, import `database/schema.sql`.
4. Seed the marking accounts:

```text
C:\xampp\php\php.exe backend\database\seed_demo_users.php
C:\xampp\php\php.exe backend\database\seed_superadmin.php
```

5. Start the React app:

```text
cd frontend
npm install
npm run dev
```

6. Open the URL Vite prints, usually `http://localhost:5173/`.

`npm install` only installs packages. `npm run dev` starts the page.

## Accounts for marking

Password for all demo accounts: `Password123!`

| Role | Email |
|---|---|
| Resident | resident@majiresolve.test |
| Officer | officer@majiresolve.test |
| Technician | technician@majiresolve.test |
| Superadmin | superadmin@majiresolve.test |

Public registration always creates a **resident**. After register, the user is taken to the report form.

## Marking workflow

1. Log in as **resident** and report an incident.
2. Log in as **officer**, move it to Under Review, then assign the technician.
3. Log in as **technician**, start work, then mark it resolved.
4. Log in as **officer** and close it, or as **resident** confirm Sorted and leave feedback.
5. Open the incident and check the status history.

## What to mark

- React interface, components, state, props and Bootstrap layout
- PHP sessions, validation, PDO and JSON API
- Secure register, login, logout and password reset
- Role-based pages and server-side permission checks
- Incident create, read, update and cancel
- One connected demonstration workflow

## Honest scope

MajiResolve does not repair water infrastructure. It improves reporting, assignment, tracking and accountability.
