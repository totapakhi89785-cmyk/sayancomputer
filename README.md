# Sayan Computer

Premium black-and-gold business website with an admin dashboard, individual password-protected customer holders, private document uploads (PDF/PPTX/DOCX), price management and logo upload.

## Important
This project requires a free Supabase project for database/auth/storage and a Vercel account for deployment. Vercel/GitHub alone do not provide a secure database or private document storage. Never expose `SUPABASE_SERVICE_ROLE_KEY` in browser code or commit `.env.local`.

## 1. Install
- Install Node.js LTS (https://nodejs.org) and Git (https://git-scm.com).
- Extract this folder, open it in VS Code, open Terminal.
- Run `npm install` then `npm run dev`.

## 2. Supabase setup
1. Create a project at https://supabase.com.
2. Open SQL Editor and run all of `supabase/schema.sql`.
3. In Project Settings → API, copy Project URL, anon/public key and service_role key.
4. Create `.env.local` based on `.env.example` and fill all three values.
5. In Supabase Authentication → Users, create the one admin user with email/password.
6. Copy that user's UUID. In SQL Editor run: `insert into public.admin_users(user_id) values ('YOUR-USER-UUID');`
7. Restart the dev server after changing environment variables.

## 3. Run
`npm run dev` then open http://localhost:3000. Admin: http://localhost:3000/admin.

## 4. Deploy
1. Create a GitHub repository and push this project.
2. Import the repository at https://vercel.com/new.
3. Add the same three environment variables in Vercel → Project → Settings → Environment Variables.
4. Deploy.

## Admin usage
- Sign in at `/admin` with the Supabase admin user.
- Create a holder with customer name, unique holder code and password (minimum 6 characters).
- Select a holder to upload a PDF, PPTX or DOCX (up to 25 MB).
- Add/remove prices and upload a replacement logo.
- Give the customer their holder code and password.

## Security notes
- Storage bucket is private. Customer files are not publicly listed. Access is verified server-side and signed URLs expire after 5 minutes. Holder access tokens expire after 10 minutes.
- Use a strong unique admin password. Keep service-role key secret.
- Before real customer use, test with non-sensitive sample files and review backup/retention requirements.

## Current scope / next improvements
This is a working starter implementation. The uploaded logo is stored in private storage but is not yet wired into the public header; document preview uses the browser's built-in viewer for supported formats, and office files may download depending on browser. A dedicated Office preview conversion service would require an additional provider or conversion pipeline.
