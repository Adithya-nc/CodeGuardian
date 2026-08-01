import os
import re

def migrate_file(filepath, feature):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # Find all instances of groq_chat
    # This is a complex regex because groq_chat spans multiple lines
    # Usually it looks like:
    # client = get_groq_client()
    # content = groq_chat(
    #     client,
    #     system='...',
    #     user=...,
    #     json_mode=True|False
    # )

    pattern = re.compile(
        r'client\s*=\s*get_groq_client\(\)\s*.*?content\s*=\s*groq_chat\(\s*client,\s*system=(.*?),\s*user=(.*?)(?:,\s*model=(.*?))?(?:,\s*json_mode=(True|False))?\s*\)',
        re.DOTALL
    )

    def replacer(match):
        system_val = match.group(1).strip()
        user_val = match.group(2).strip()
        model_val = match.group(3)
        json_mode_val = match.group(4)
        
        # Clean up trailing commas from user_val if model or json_mode was omitted but comma was there
        if user_val.endswith(','):
            user_val = user_val[:-1].strip()
            
        payload_args = f"system_prompt={system_val}, user_prompt={user_val}"
        
        if model_val:
            model_val = model_val.strip()
            if model_val.endswith(','): model_val = model_val[:-1].strip()
            payload_args += f", model={model_val}"
        else:
            payload_args += f", model='llama-3.1-8b-instant'"
            
        if json_mode_val:
            payload_args += f", json_mode={json_mode_val}"

        replacement = (
            f'payload_ai = AIPayload({payload_args})\n'
            f'        res = await orchestrator.execute(payload_ai, feature="{feature}")\n'
            f'        content = res.content if res.success else ""'
        )
        return replacement

    new_content = pattern.sub(replacer, content)
    
    # Also fix extract_json(content) -> json.loads(content) if content else None
    new_content = re.sub(
        r'parsed\s*=\s*extract_json\(content\)',
        r'parsed = json.loads(content) if content else None',
        new_content
    )

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(new_content)
    print(f"Migrated {filepath}")

migrate_file('app/api/routes/analyzer.py', 'analyzer')
migrate_file('app/api/routes/generator.py', 'generator')
migrate_file('app/api/routes/tools.py', 'analyzer')
