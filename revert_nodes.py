import os
import re

root_dir = r"c:\Projects\POC\howthingswork\src\app\[locale]"

def revert_scale_x(match):
    val = int(match.group(1))
    return f"x: {int(val / 1.55)}"

for root, dirs, files in os.walk(root_dir):
    for file in files:
        if file == "page.tsx":
            path = os.path.join(root, file)
            with open(path, "r", encoding="utf-8") as f:
                content = f.read()
            
            new_content = re.sub(r"x:\s*(\d+)", revert_scale_x, content)
            
            with open(path, "w", encoding="utf-8") as f:
                f.write(new_content)

print("Reverted all x coordinates in page.tsx files by 1.55x")
