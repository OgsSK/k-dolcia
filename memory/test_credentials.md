# Test credentials (production Supabase — be careful)
Password for all 3 accounts: env var TEST_ACCOUNTS_PASSWORD (run `printenv TEST_ACCOUNTS_PASSWORD`), never print it in reports.
- Admin: contact@actoos.com
- Vendeur: salifkane726@gmail.com
- Client: moustaphadao001@gmail.com
App (prod build): http://localhost:3005 — start: `bash -c '. /tmp/runenv.sh && nohup npx next start -p 3005 > /tmp/start.log 2>&1 &'` from /app
Login page: /connexion
Preview URL (Next prod build on :3000 via supervisor): https://829fe79c-3b68-4377-b3c5-7f6535c5c935.preview.emergentagent.com — rebuild with `bash /app/frontend/build.sh` then `sudo supervisorctl restart frontend`
