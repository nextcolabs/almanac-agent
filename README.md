# Almanac for AI agents

Every AI you use keeps its own memory. [Almanac](https://almanac.io) gives a team one place to keep what every AI should know: its rules, what it decided, and what matters now. Claude, ChatGPT, Codex, Cursor, and other AIs that can connect work from the same pages, and people can open, edit, and approve them.

Once connected, ask your agent:

- "Get briefed on how our team works from Almanac, then tell me what changed this week."
- "What did we decide about pricing? Find the doc and link it."
- "Save what we just worked out as a doc in Almanac."

To have an agent walk you through setup, paste this into it: "Set up Almanac for my team: https://almanac.io/setup.md".

This repo connects your agent to Almanac's remote MCP server at `https://almanac.io/mcp` (streamable HTTP, OAuth sign-in). Your agent acts as you: it opens only what you can open, and every change shows in history as made by your agent for you. You'll need an Almanac account; sign up at [almanac.io](https://almanac.io).

## Connect

**Claude Code** (connector plus skills):

```sh
claude plugin marketplace add nextcolabs/almanac-agent
claude plugin install almanac@almanac
```

Checked end to end on 2026-12-13 in a clean project with a scratch HOME: both commands succeed, `claude plugin validate` passes, four skills install, and the connector resolves to `https://almanac.io/mcp` (it then asks you to sign in).

Or just the connector: `claude mcp add --transport http --scope user almanac https://almanac.io/mcp`

**Codex:** `codex mcp add almanac --url https://almanac.io/mcp && codex mcp login almanac`

**Codex plugin** (connector plus skills): `codex plugin marketplace add nextcolabs/almanac-agent`, then install `almanac` from the plugin list.

**Gemini CLI:** `gemini extensions install https://github.com/nextcolabs/almanac-agent` (also listed in the [Gemini CLI extensions gallery](https://geminicli.com/extensions/))

**Cursor:** [Add to Cursor](cursor://anysphere.cursor-deeplink/mcp/install?name=almanac&config=eyJ1cmwiOiJodHRwczovL2FsbWFuYWMuaW8vbWNwIn0=)

**VS Code:** `code --add-mcp '{"name":"almanac","type":"http","url":"https://almanac.io/mcp"}'`

**Cursor rule** (tells Cursor when to use Almanac): copy [`.cursor/rules/almanac.mdc`](.cursor/rules/almanac.mdc) into your project's `.cursor/rules/`.

**ChatGPT:** install [Almanac in ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6b0b4b9c455c8191a16d9cf1152da0e8) and sign in.

**Claude app:** add a custom connector with the address `https://almanac.io/mcp` and sign in. Steps: [almanac.io/docs/claude](https://almanac.io/docs/claude/).

## What your agent can do

- Get briefed in one step: your team's guide, what changed this week, and what is waiting for you
- List, search, and read docs, a whole doc or one section at a time
- Create a doc, or suggest an edit that a person accepts (an admin can allow direct edits)
- Comment, reply, resolve threads, and turn a thread into a task
- List the requests people left for it in comments, when you ask what is waiting
- Keep docs as plain markdown files in your GitHub repo, if you connect one. That is optional

Full tool list and guide for agents: [almanac.io/llms-full.txt](https://almanac.io/llms-full.txt).

## Skills

Add them to any agent the [skills](https://skills.sh) CLI supports. Connect Almanac in that agent first.

```sh
npx skills add nextcolabs/almanac-agent
```

- `almanac`: one skill for all of it: find answers, write docs, handle asks
- `almanac-write-doc`: write a plan, spec, or notes as an Almanac doc, or suggest an edit
- `almanac-find-answer`: answer a question from the team's docs and link the doc
- `almanac-answer-asks`: handle the comments where people asked your agent for something

## Workflow tools

[n8n node and Zapier plan](integrations/README.md).

## Listings

Official MCP registry: `io.almanac/almanac`. Glama: [io.almanac/almanac](https://glama.ai/mcp/connectors/io.almanac/almanac).

Support: adam@almanac.io. Privacy: [almanac.io/privacy](https://almanac.io/privacy/).
