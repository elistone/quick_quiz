## Summary

<!-- What changed and why. A diagram, file tree or short diff sketch if it helps; one line is fine for a tiny change. -->

Closes: <!-- ticket link or #number -->

## Evidence

<!-- Label each item: Ran (you executed it), Read (you inspected code), or Not available (say why). -->

- **Before:**
- **After:**

## Merge danger

**Door:** <!-- two-way (easy to roll back) or one-way (hard to undo: migrations, deletions, public API changes) -->

**Blast radius:** <!-- who or what breaks if this is wrong -->

## Checklist

- [ ] On a feature branch, CI passes
- [ ] No secrets in code, commits, logs or screenshots
- [ ] Touches auth, tokens, permissions, external APIs or CI/CD? → security review done (or N/A)
- [ ] I can explain every line in this PR, including any an agent wrote
