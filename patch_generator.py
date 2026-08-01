import re

with open("backend/app/api/routes/generator.py", "r", encoding="utf-8") as f:
    content = f.read()

# Replace user_prompt in generate-cicd which uses steps_str
old_prompt = 'user_prompt=f"Generate {payload.platform} pipeline for {payload.stack} stack.\\nRequired steps: {steps_str}"'
new_prompt = 'user_prompt=f"Generate {payload.platform} pipeline for {payload.stack} stack.\\nRequired steps: {', '.join(payload.steps) if payload.steps else \\"Standard steps\\"}"'
# In Python, we can't use \\" inside f-string interpolation expression in older python versions easily, 
# so I'll just write:
new_prompt = 'user_prompt="Generate {} pipeline for {} stack.\\nRequired steps: {}".format(payload.platform, payload.stack, ", ".join(payload.steps) if payload.steps else "Standard steps")'

if old_prompt in content:
    content = content.replace(old_prompt, new_prompt)
    with open("backend/app/api/routes/generator.py", "w", encoding="utf-8") as f:
        f.write(content)
    print("generator.py patched!")
else:
    print("Could not find old_prompt in generator.py")

