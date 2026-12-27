# Skill audit

Repository-local installs use the official Codex `skill-installer/scripts/install-skill-from-github.py` with `--dest .agents/skills`. Installed skills are available for discovery next turn. Third-party files are excluded from Git; no hooks, proxies, runtimes, or global configuration were installed.

| Source                               | Upstream HEAD recorded during installation | Result                                                                                                                                              |
| ------------------------------------ | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| DietrichGebert/ponytail              | Existing user-managed installation         | Inspected and applied; not overwritten                                                                                                              |
| obra/superpowers                     | 522986dabe61efd8bee711a6ffe30df679cf6195   | Installed systematic-debugging, verification-before-completion, test-driven-development, writing-plans, executing-plans, requesting-code-review     |
| GoogleChrome/modern-web-guidance     | f86bda736bdb4cf7391e097b74adb0c2c8b700d0   | Installed skills/chrome-extensions                                                                                                                  |
| openai/skills                        | 49f948faa9258a0c61caceaf225e179651397431   | Installed skills/.curated/playwright                                                                                                                |
| vercel-labs/agent-skills             | 18e8440f8e9eebe072fe1617bf19af957e942a97   | Installed skills/react-best-practices; deferred activation                                                                                          |
| JuliusBrussee/caveman                | 95227c7c981aa64e97c2398cb3d704e2612fe4b7   | Installed skills/caveman only                                                                                                                       |
| vercel-labs/web-interface-guidelines | 434b7f91364665f2f733b310ec54809bf8f37937   | Installation failed: neither root nor skills/web-design-guidelines contained a standalone skill; recursive upstream tree also contained no SKILL.md |

These are observed HEADs, not independently proven archive hashes. Reinstallation should use explicit `--ref` commit IDs. Existing custom TDD skill was not overwritten; Superpowers' requested TDD skill has a different directory name.

Reviewed the installer script before running it. Read applicable Chrome extension guidance and references, TDD and verification guidance, standalone Caveman and Playwright instructions. Deferred unused skills. Skill instructions are guidance; project safety and user requirements take precedence. No skill scripts or hooks were executed beyond the reviewed official installer.
