import os

routes_dir = 'app/api/routes'
all_code = ""

for file in ['analyzer.py', 'generator.py', 'chat.py', 'tools_new.py', 'endpoints.py']:
    path = os.path.join(routes_dir, file)
    if os.path.exists(path):
        with open(path, 'r', encoding='utf-8') as f:
            all_code += f.read() + "\n"

# The header is repeated multiple times.
# Find the first header.
first_router = all_code.find('@router.')
header = all_code[:first_router]

# Find all blocks starting with @router.
import re
blocks = re.split(r'\n(?=@router\.)', all_code[first_router:])

# Deduplicate blocks based on their function name
unique_blocks = {}
for block in blocks:
    match = re.search(r'async def (\w+)\(', block)
    if match:
        name = match.group(1)
        unique_blocks[name] = block
    elif "websocket_analysis" in block:
        unique_blocks["websocket_analysis"] = block
    else:
        # Might be a non-async def or just random router setup
        pass

analyzer_funcs = ['analyze_code_quality', 'analyze_complexity', 'security_analysis', 'analyze_custom', 'analyze_github', 'analyze_file', 'detect_duplicates', 'score_quality', 'profile_performance', 'enterprise_analyze', 'websocket_analysis']
generator_funcs = ['generate_code_explanations', 'generate_documentation', 'generate_perfect_code', 'generate_tests', 'generate_walkthrough', 'refactor_code', 'generate_project', 'fix_bugs', 'smart_refactor', 'generate_tests_advanced', 'generate_cicd', 'generate_docs', 'apply_issue_fix']
chat_funcs = ['code_chat']
tools_funcs = ['scan_dependencies', 'generate_diagram']

analyzer_blocks = []
generator_blocks = []
chat_blocks = []
tools_blocks = []
other_blocks = []

for name, block in unique_blocks.items():
    if name in analyzer_funcs:
        analyzer_blocks.append(block)
    elif name in generator_funcs:
        generator_blocks.append(block)
    elif name in chat_funcs:
        chat_blocks.append(block)
    elif name in tools_funcs:
        tools_blocks.append(block)
    else:
        other_blocks.append(block)

clean_header = header.split('router = APIRouter()')[0] + 'router = APIRouter()\n'

with open(os.path.join(routes_dir, 'analyzer.py'), 'w', encoding='utf-8') as f:
    f.write(clean_header + "\n" + "\n\n".join(analyzer_blocks))

with open(os.path.join(routes_dir, 'generator.py'), 'w', encoding='utf-8') as f:
    f.write(clean_header + "\n" + "\n\n".join(generator_blocks))

with open(os.path.join(routes_dir, 'chat.py'), 'w', encoding='utf-8') as f:
    f.write(clean_header + "\n" + "\n\n".join(chat_blocks))

with open(os.path.join(routes_dir, 'tools.py'), 'w', encoding='utf-8') as f:
    f.write(clean_header + "\n" + "\n\n".join(tools_blocks))

with open(os.path.join(routes_dir, 'endpoints.py'), 'w', encoding='utf-8') as f:
    f.write(clean_header + "\n" + "\n\n".join(other_blocks))

print("Split complete!")
print(f"Analyzer: {len(analyzer_blocks)} blocks")
print(f"Generator: {len(generator_blocks)} blocks")
print(f"Chat: {len(chat_blocks)} blocks")
print(f"Tools: {len(tools_blocks)} blocks")
print(f"Other: {len(other_blocks)} blocks")
