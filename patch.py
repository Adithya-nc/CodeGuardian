import re

path = "src/features/analyzer/components/results/results-view.tsx"
with open(path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Remove BenchmarkSimulator and ASTVisualizer definitions (lines ~167 to ~304)
content = re.sub(r'const BenchmarkSimulator: FC<\{ complexity: any \}> = \(\{ complexity \}\) => \{[\s\S]*?const ASTVisualizer: FC<\{ code: string \}> = \(\{ code \}\) => \{[\s\S]*?^\};\n', '', content, flags=re.MULTILINE)

# 2. Remove TabsTrigger for Benchmark and AST
content = re.sub(r'\{\s*id:\s*\'benchmark\',\s*icon:\s*Activity,\s*label:\s*\'Benchmark\'\s*\},?\n\s*', '', content)
content = re.sub(r'\{\s*id:\s*\'ast\',\s*icon:\s*Network,\s*label:\s*\'AST\'\s*\},?\n\s*', '', content)

# 3. Remove TabsContent for benchmark and ast
content = re.sub(r'<TabsContent value="benchmark"[\s\S]*?</TabsContent>\s*', '', content)
content = re.sub(r'<TabsContent value="ast"[\s\S]*?</TabsContent>\s*', '', content)

# 4. Highlight Generate Perfect Code button
old_button = 'className="w-full py-8 group h-16 rounded-2xl bg-foreground text-background hover:bg-foreground/90 hover:scale-[1.01] transition-all overflow-hidden relative shadow-2xl shadow-foreground/20"'
new_button = 'className="w-full py-8 group h-16 rounded-2xl bg-gradient-to-r from-primary to-accent text-primary-foreground hover:scale-[1.02] transition-all overflow-hidden relative shadow-[0_0_40px_rgba(var(--primary-rgb),0.5)] border border-primary-foreground/20"'
content = content.replace(old_button, new_button)

with open(path, "w", encoding="utf-8") as f:
    f.write(content)

print("Done")
