import json
import re
from typing import Dict, Optional, Any, List

def extract_json(content: str) -> Optional[Dict]:
    """Robustly extract the first JSON object from an LLM response."""
    try:
        return json.loads(content)
    except Exception:
        pass
    try:
        match = re.search(r"\{[\s\S]*\}", content)
        if match:
            return json.loads(match.group(0))
    except Exception:
        pass
    try:
        match = re.search(r"\[[\s\S]*\]", content)
        if match:
            return {"items": json.loads(match.group(0))}
    except Exception:
        pass
    return None
