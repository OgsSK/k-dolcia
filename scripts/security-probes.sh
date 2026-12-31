#!/bin/bash
# Security regression probes against Supabase REST using real user sessions (no secrets printed)
set -a; . /app/frontend/.env; set +a
U=$NEXT_PUBLIC_SUPABASE_URL; K=$NEXT_PUBLIC_SUPABASE_ANON_KEY
tok() { curl -s "$U/auth/v1/token?grant_type=password" -H "apikey: $K" -H "Content-Type: application/json" \
  -d "{\"email\":\"$1\",\"password\":\"$TEST_ACCOUNTS_PASSWORD\"}" | python3 -c "import sys,json;print(json.load(sys.stdin).get('access_token',''))"; }
uid() { python3 -c "import sys,json,base64;p=sys.argv[1].split('.')[1];p+='='*(-len(p)%4);print(json.loads(base64.urlsafe_b64decode(p))['sub'])" "$1"; }
CT=$(tok moustaphadao001@gmail.com); ST=$(tok salifkane726@gmail.com)
CID=$(uid "$CT")
echo "1 client sets role=admin:"; curl -s -X PATCH "$U/rest/v1/user_profiles?id=eq.$CID" -H "apikey: $K" -H "Authorization: Bearer $CT" -H "Content-Type: application/json" -d '{"role":"admin"}' | head -c 160; echo
echo "2 client edits own name (must work):"; curl -s -o /dev/null -w "%{http_code}\n" -X PATCH "$U/rest/v1/user_profiles?id=eq.$CID" -H "apikey: $K" -H "Authorization: Bearer $CT" -H "Content-Type: application/json" -d '{"orders_seen_at":"2026-12-31T00:00:00Z"}'
SID=$(curl -s "$U/rest/v1/stores?select=id&seller_id=not.is.null&limit=1" -H "apikey: $K" -H "Authorization: Bearer $ST" | python3 -c "import sys,json;print(json.load(sys.stdin)[0]['id'])")
echo "3 seller sets commission_exempt:"; curl -s -X PATCH "$U/rest/v1/stores?id=eq.$SID" -H "apikey: $K" -H "Authorization: Bearer $ST" -H "Content-Type: application/json" -d '{"commission_exempt":true}' | head -c 160; echo
echo "4 seller sets commission_rate=0:"; curl -s -X PATCH "$U/rest/v1/stores?id=eq.$SID" -H "apikey: $K" -H "Authorization: Bearer $ST" -H "Content-Type: application/json" -d '{"commission_rate":0}' | head -c 160; echo
echo "5 seller clears commission_suspended_at:"; curl -s -X PATCH "$U/rest/v1/stores?id=eq.$SID" -H "apikey: $K" -H "Authorization: Bearer $ST" -H "Content-Type: application/json" -d '{"commission_suspended_at":null}' | head -c 160; echo
echo "6 seller reads delivery_otp:"; curl -s "$U/rest/v1/orders?select=id,delivery_otp&limit=1" -H "apikey: $K" -H "Authorization: Bearer $ST" | head -c 160; echo
echo "7 seller reads orders normal columns (must work):"; curl -s -o /dev/null -w "%{http_code}\n" "$U/rest/v1/orders?select=id,total,status&limit=1" -H "apikey: $K" -H "Authorization: Bearer $ST"
echo "8 client inserts order directly:"; curl -s -X POST "$U/rest/v1/orders" -H "apikey: $K" -H "Authorization: Bearer $CT" -H "Content-Type: application/json" -d "{\"client_id\":\"$CID\",\"store_id\":\"$SID\",\"total\":1}" | head -c 160; echo
echo "9 anon calls admin_delete_user_identities:"; curl -s -X POST "$U/rest/v1/rpc/admin_delete_user_identities" -H "apikey: $K" -H "Content-Type: application/json" -d "{\"p_user_id\":\"$CID\"}" | head -c 160; echo
echo "10 anon lists payment-proofs:"; curl -s -X POST "$U/storage/v1/object/list/payment-proofs" -H "apikey: $K" -H "Authorization: Bearer $K" -H "Content-Type: application/json" -d '{"prefix":"","limit":5}' | head -c 160; echo
