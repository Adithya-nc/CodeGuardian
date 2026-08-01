import re

with open("backend/app/api/routes/generator.py", "r", encoding="utf-8") as f:
    content = f.read()

# Fix steps_str
content = content.replace('steps_str = ", ".join(payload.steps)', 'steps_str = ", ".join(payload.steps) if payload.steps else "Standard steps"')
# Wait, let me check if steps_str was defined at all.
