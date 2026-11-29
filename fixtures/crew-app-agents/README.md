# crew-app-agents

Fixture for Wall Doctor Issue #152. It has the shape of the Wall Doctor
repository itself: a Kiro Crew app manifest (`app.json`) that declares an
agent in a root-level `agents/` directory, next to Kiro agents in
`.kiro/agents`. Before Issue #152 the harness checks read only the top-level
`.kiro/agents/*.json`, so none of these definitions was examined.

| File | Population | What the checks must see |
| --- | --- | --- |
| `agents/watcher.json` | Crew app agent (declared by `app.json`) | H1 parse OK; H2 v2-style `allowedTools`; H4 relative MCP command `./bin/build-watch-mcp` not found (unconfirmed for Crew); H5 no deny rule |
| `.kiro/agents/reviewer.md` | Markdown agent | front matter parses; `permissions` with `effect: allow` only, so no deny rule |
| `.kiro/agents/release-notes.md` | Markdown agent | **defect**: `description: Use when: ...` is not valid YAML, so H1 reports an unparseable front matter |
| `.kiro/agents/team/helper.json` | JSON agent in a subdirectory | H1 parse OK; outside the automatic upgrade's scan |
| `.kiro/agents/prompts/helper.md` | prompt file of `team/helper.json` | not an agent definition |
| `.kiro/agents/README.md` | Markdown without front matter | not taken as an agent definition (tool-side note) |

No file defines a deny rule, so H5 is a sign that covers every definition.
Do not "fix" the planted defects; the snapshot test relies on them.
