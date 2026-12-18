"""Invoked by the local CLI inside ai-service. Read from stdin only."""
import json, sys, urllib.request, urllib.error
email=sys.stdin.readline().strip()
password=sys.stdin.readline().rstrip('\r\n')
if not email or not 12<=len(password.encode())<=72:
    sys.exit('Enter a new email and a 12-72 byte password.')
payload=json.dumps(dict(fullName='FoodAI Admin',email=email,password=password)).encode()
req=urllib.request.Request('http://backend:8080/api/v1/auth/register',data=payload,headers={'Content-Type':'application/json'})
try:
    with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(req,timeout=15) as r:
        if r.status!=201:sys.exit('Registration failed.')
        print(int(json.load(r)['id']))
except urllib.error.HTTPError as e:
    sys.exit(f'Registration failed (HTTP {e.code}). Use a new email, letters and digits. Existing accounts are never promoted.')
