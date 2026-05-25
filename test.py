import urllib.request
import json
import ssl

req = urllib.request.Request(
    'http://127.0.0.1:8000/api/analyze-code-quality', 
    data=b'{"code": "print(1)"}', 
    headers={'Content-Type': 'application/json'}
)
try:
    with urllib.request.urlopen(req) as response:
        print(response.read().decode())
except urllib.error.HTTPError as e:
    print('Error:', e.code, e.read().decode())
