# Changelog

## 2026

- Rebuilt the front end as a React + TypeScript single-page app with Vite.
- Replaced the PHP page-per-form backend with a plain PHP 8 REST API returning JSON.
- Normalised the schema: foreign keys, clearer column names, status workflows for leave and complaint tickets.
- Security: bcrypt password hashes, session-based identity, CSRF checks, role checks on every route, server-side validation, login throttling.
- Docker Compose brings up MySQL and the PHP app together; XAMPP instructions for a local install.
- Forty end-to-end API tests, linting, and the Vite build in GitHub Actions.

## November 2023

- First release as a college project. Multi-page PHP app with MySQL, based on a template from CodeAstro.
- Separate student and admin portals with Bootstrap 4 styling.
- Student: dashboard, room and fee details, temporary leave applications, enquiries and complaints, profile.
- Admin: dashboard, student management, room allocation, courses, leave and complaint review, search and paging.
