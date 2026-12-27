"""Advisory Python checks. Examine source only, never evaluate it."""

import ast

from app.services.checks import Finding

AVERAGE = "Empty input can cause division by zero"
EXTREME = "Empty input can raise ValueError"
INDEX = "Loop can index past the end of the sequence"
PERCENT = "Check the fixed percentage denominator"
MIXED = "Numeric string mixed with numbers"


def reference(node):
    """Match plain variables and attributes, avoiding calls with side effects."""
    if isinstance(node, ast.Name):
        return node.id
    if isinstance(node, ast.Attribute):
        attrs = []
        while isinstance(node, ast.Attribute):
            attrs.append(node.attr)
            node = node.value
        if isinstance(node, ast.Name):
            return ".".join([node.id, *reversed(attrs)])
    return None


def argument(node, *names):
    if (
        isinstance(node, ast.Call)
        and reference(node.func) in names
        and len(node.args) == 1
        and all(k.arg == "key" for k in node.keywords)
    ):
        return reference(node.args[0])
    return None


def _function_risks(node):
    # Restrict to straight-line functions. A guard, try block, conditional
    # expression or alternate return may enforce a non-empty precondition.
    body = node.body[1:] if ast.get_docstring(node) is not None else node.body
    if not body or not isinstance(body[-1], ast.Return):
        return
    result = body[-1].value
    params = {
        a.arg for a in (*node.args.posonlyargs, *node.args.args, *node.args.kwonlyargs)
    }
    if (
        len(body) == 1
        and (seq := argument(result, "min", "max"))
        and reference(result.func) not in params
    ):
        yield Finding(
            line=result.lineno,
            severity="Medium",
            title=EXTREME,
            detail=f"{reference(result.func)}({seq}) raises ValueError if the collection is empty. Guard it or set a default.",
        )
    if not isinstance(result, ast.BinOp) or "sum" in params:
        return
    ratio = result
    percent = (
        isinstance(result.op, ast.Mult)
        and isinstance(result.right, ast.Constant)
        and result.right.value == 100
    )
    if percent:
        ratio = result.left
    if not isinstance(ratio, ast.BinOp) or not isinstance(ratio.op, ast.Div):
        return
    total = ratio.left
    if len(body) == 2 and isinstance(body[0], ast.Assign) and len(body[0].targets) == 1:
        if not isinstance(total, ast.Name) or total.id != reference(body[0].targets[0]):
            return
        total = body[0].value
    elif len(body) != 1:
        return
    seq = argument(total, "sum")
    if not seq:
        return
    if "len" not in params and seq == argument(ratio.right, "len"):
        yield Finding(
            line=ratio.lineno,
            severity="High",
            title=AVERAGE,
            detail=f"len({seq}) is zero for an empty collection. Handle that case before computing the average.",
        )
    if (
        percent
        and isinstance(ratio.right, ast.Constant)
        and type(ratio.right.value) in (int, float)
        and ratio.right.value > 0
    ):
        yield Finding(
            line=ratio.lineno,
            severity="Medium",
            title=PERCENT,
            detail=f"This assumes the maximum total is always {ratio.right.value}. If the number of scores varies, derive the maximum from the count and the points per score.",
        )


def _index_risk(loop):
    if not isinstance(loop.target, ast.Name) or not isinstance(loop.iter, ast.Call):
        return None
    if reference(loop.iter.func) != "range" or len(loop.iter.args) != 1:
        return None
    bound = loop.iter.args[0]
    if not (
        isinstance(bound, ast.BinOp)
        and isinstance(bound.op, ast.Add)
        and isinstance(bound.right, ast.Constant)
        and bound.right.value == 1
    ):
        return None
    seq = argument(bound.left, "len")
    # Only inspect the first expression, before any possible guard or break.
    first = loop.body[0]
    if isinstance(first, ast.If):
        expr = first.test
    elif isinstance(first, (ast.Assign, ast.Expr, ast.Return)):
        expr = first.value
    else:
        return None
    if (
        not seq
        or expr is None
        or any(
            isinstance(x, (ast.BoolOp, ast.IfExp, ast.Lambda, ast.comprehension))
            for x in ast.walk(expr)
        )
    ):
        return None
    if any(
        isinstance(x, ast.Subscript)
        and reference(x.value) == seq
        and reference(x.slice) == loop.target.id
        for x in ast.walk(expr)
    ):
        return Finding(
            line=loop.lineno,
            severity="High",
            title=INDEX,
            detail=f"The final index is len({seq}), which raises IndexError if reached. Iterate over {seq} directly or remove the extra step.",
        )
    return None


def python_risks(code: str) -> list[Finding]:
    try:
        tree = ast.parse(code)
    except (SyntaxError, RecursionError, ValueError, OverflowError):
        return []
    issues = []
    numeric = set()
    mixed = []
    for node in ast.walk(tree):
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            issues.extend(_function_risks(node))
        elif isinstance(node, ast.For) and (issue := _index_risk(node)):
            issues.append(issue)
        elif isinstance(node, ast.Call) and (name := reference(node.func)):
            # Only flag a numeric-looking string if another call supplies
            # a purely numeric list in the same argument position.
            for pos, arg in enumerate(node.args):
                if not isinstance(arg, ast.List) or not arg.elts:
                    continue
                values = [x.value for x in arg.elts if isinstance(x, ast.Constant)]
                numbers = sum(type(v) in (int, float) for v in values)
                if numbers == len(arg.elts):
                    numeric.add((name, pos))
                elif numbers and any(
                    isinstance(v, str) and v.strip().isdecimal() for v in values
                ):
                    mixed.append(((name, pos), arg.lineno))
    for key, line in mixed:
        if key in numeric:
            issues.append(
                Finding(
                    line=line,
                    severity="Medium",
                    title=MIXED,
                    detail="Other calls supply numbers here. A string can make sum() raise TypeError. Validate or convert inputs before arithmetic.",
                )
            )
    return issues
