import sys
import json
import re

text = sys.argv[1].lower()

data = {
    "income": None,
    "job": None,
    "consent": False
}

# -------- Income Detection --------
import re

income_match = re.search(r'(\d{1,3}(,\d{3})+|\d+)', text)

if income_match:
    income_str = income_match.group()
    income_clean = income_str.replace(",", "")
    data["income"] = int(income_clean)

# -------- Job Detection --------
if "teacher" in text:
    data["job"] = "teacher"
elif "engineer" in text:
    data["job"] = "engineer"

# -------- Consent Detection --------
if "agree" in text or "consent" in text:
    data["consent"] = True

print(json.dumps(data))