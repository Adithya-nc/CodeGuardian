import os

with open('app/api/routes/endpoints.py', 'r', encoding='utf-8') as f:
    content = f.read()

# Find the first @router to get the header
first_router = content.find('@router.')
header = content[:first_router]
routes_part = content[first_router:]

# Fix header
header = header.replace('router = APIRouter()', 'router = APIRouter()\n')

# Split by '\n@router.'
# Note that we need to restore the '@router.' prefix
blocks = ['@router.' + block for block in routes_part.split('\n@router.')]

# Clean up the first block which already has @router. because of the split
blocks[0] = blocks[0].replace('@router.@router.', '@router.')

analyzer_funcs = ['def analyze_code_quality', 'def analyze_complexity', 'def security_analysis', 'def analyze_custom', 'def analyze_github', 'def analyze_file', 'def detect_duplicates', 'def score_quality', 'def profile_performance', 'def enterprise_analyze', 'websocket_analysis']
generator_funcs = ['def generate_code_explanations', 'def generate_documentation', 'def generate_perfect_code', 'def generate_tests', 'def generate_walkthrough', 'def refactor_code', 'def generate_project', 'def fix_bugs', 'def smart_refactor', 'def generate_tests_advanced', 'def generate_cicd', 'def generate_docs', 'def apply_issue_fix']
chat_funcs = ['def code_chat']
tools_funcs = ['def scan_dependencies', 'def generate_diagram']

analyzer_blocks = []
generator_blocks = []
chat_blocks = []
tools_blocks = []
other_blocks = []

for block in blocks:
    matched = False
    for func in analyzer_funcs:
        if func in block:
            analyzer_blocks.append(block)
            matched = True
            break
    if matched: continue
    
    for func in generator_funcs:
        if func in block:
            generator_blocks.append(block)
            matched = True
            break
    if matched: continue

    for func in chat_funcs:
        if func in block:
            chat_blocks.append(block)
            matched = True
            break
    if matched: continue

    for func in tools_funcs:
        if func in block:
            tools_blocks.append(block)
            matched = True
            break
    if matched: continue

    other_blocks.append(block)

os.makedirs('app/api/routes', exist_ok=True)

with open('app/api/routes/analyzer.py', 'w', encoding='utf-8') as f:
    f.write(header + "\n" + "\n\n".join(analyzer_blocks))

with open('app/api/routes/generator.py', 'w', encoding='utf-8') as f:
    f.write(header + "\n" + "\n\n".join(generator_blocks))

with open('app/api/routes/chat.py', 'w', encoding='utf-8') as f:
    f.write(header + "\n" + "\n\n".join(chat_blocks))

with open('app/api/routes/tools_new.py', 'w', encoding='utf-8') as f:
    f.write(header + "\n" + "\n\n".join(tools_blocks))

with open('app/api/routes/endpoints.py', 'w', encoding='utf-8') as f:
    f.write(header + "\n" + "\n\n".join(other_blocks))

print("Split complete.")
print(f"Analyzer: {len(analyzer_blocks)} blocks")
print(f"Generator: {len(generator_blocks)} blocks")
print(f"Chat: {len(chat_blocks)} blocks")
print(f"Tools: {len(tools_blocks)} blocks")
print(f"Other: {len(other_blocks)} blocks")
