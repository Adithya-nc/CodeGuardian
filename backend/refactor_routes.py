import re
import os

with open('app/api/routes/endpoints.py', 'r', encoding='utf-8') as f:
    code = f.read()

# Extract all imports and globals (everything before the first @router)
header_match = re.search(r'^(.*?)(?=@router\.)', code, flags=re.DOTALL)
header = header_match.group(1) if header_match else ''

# Clean up header to make it suitable for new files
header = header.replace('router = APIRouter()', 'router = APIRouter()\n')

def extract_funcs(names):
    extracted = []
    global code
    for name in names:
        # Match from @router... def name( to the next @router or EOF
        pattern = r'(@router\.[a-z]+\("[^"]+"\)[^\n]*\n(?:@[^\n]+\n)*async def ' + name + r'\b.*?(?=\n@router\.|\Z))'
        match = re.search(pattern, code, flags=re.DOTALL)
        if match:
            extracted.append(match.group(1))
            # Remove from original
            code = code.replace(match.group(1), '')
        else:
            print(f"Warning: Could not find function {name}")
    return '\n\n'.join(extracted)

# Groupings
analyzer_funcs = ['analyze_code_quality', 'analyze_complexity', 'security_analysis', 'analyze_custom', 'analyze_github', 'analyze_file', 'detect_duplicates', 'score_quality', 'profile_performance', 'enterprise_analyze', 'websocket_analysis']
generator_funcs = ['generate_code_explanations', 'generate_documentation', 'generate_perfect_code', 'generate_tests', 'generate_walkthrough', 'refactor_code', 'generate_project', 'fix_bugs', 'smart_refactor', 'generate_tests_advanced', 'generate_cicd', 'generate_docs', 'apply_issue_fix']
chat_funcs = ['code_chat']

analyzer_code = header + "\n" + extract_funcs(analyzer_funcs)
generator_code = header + "\n" + extract_funcs(generator_funcs)
chat_code = header + "\n" + extract_funcs(chat_funcs)

# tools_funcs = ['scan_dependencies', 'generate_diagram']
tools_funcs = ['scan_dependencies', 'generate_diagram']
tools_code = header + "\n" + extract_funcs(tools_funcs)

os.makedirs('app/api/routes', exist_ok=True)

with open('app/api/routes/analyzer.py', 'w', encoding='utf-8') as f:
    f.write(analyzer_code)

with open('app/api/routes/generator.py', 'w', encoding='utf-8') as f:
    f.write(generator_code)

with open('app/api/routes/chat.py', 'w', encoding='utf-8') as f:
    f.write(chat_code)

with open('app/api/routes/tools_new.py', 'w', encoding='utf-8') as f:
    f.write(tools_code)

# Write the remaining endpoints.py (health check, etc)
with open('app/api/routes/endpoints.py', 'w', encoding='utf-8') as f:
    f.write(code)

print("Refactoring complete.")
