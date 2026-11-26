# Crestfield College Results Portal

React site + Netlify Function + Neon (Postgres). No commands to run: push to GitHub and set three values in Netlify.

## Go live
1. Copy this folder's contents into your GitHub repo (the one connected to Netlify) and push:
       git add .
       git commit -m "Results portal"
       git push
   Netlify builds it by itself.
2. Open `https://YOUR-SITE.netlify.app/setup`. It generates two secret values for you and shows a live checklist.
3. In Netlify (Site configuration, Environment variables) add three variables, with these exact names:
   - `DATABASE_URL`: from Neon, click Connect, tick Pooled connection, copy the string starting with postgresql://
   - `APP_SECRET`: the value shown on the /setup page
   - `ADMIN_CODE`: the value shown on the /setup page (this is your admin login, like AD-XXXX-XXXX-XXXX)
4. Deploys, Trigger deploy, Clear cache and deploy site. Press "Check again" on /setup until everything is green.
5. Open the home page and log in with your ADMIN_CODE.

The site creates its own database tables the first time it starts. There is nothing to migrate.

## Keep safe
- Save APP_SECRET and ADMIN_CODE somewhere private. Do NOT change APP_SECRET later: every teacher and parent code would stop working.
- To change the admin code: change ADMIN_CODE in Netlify and redeploy. The old one stops working. No screen in the site can change it.

## First steps inside the site
1. Classes & subjects: add classes and subjects, tick each class's compulsory subjects, fill in the principal's name and the next term date.
2. Teachers: register each one (subjects and classes), then set form teachers. Give each teacher their code.
3. Students: register one by one or upload a CSV (columns: name, gender, class, parent_name, parent_phone). Give each new parent code to the parent.
4. Each term: teachers enter and submit scores, form teachers rate their class, admin marks fees paid. Results reach parents automatically once a class is complete.
5. New term: Classes & subjects, Start new term. Old terms stay in the archive.

## For developers
- `npm install`, `npm test` (123 checks, no database needed), `npm run build:preview` (in-browser demo with sample data).
"# School-result" 
