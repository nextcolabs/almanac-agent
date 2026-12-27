# Almanac

Every AI you use keeps its own memory. [Almanac](https://almanac.io) gives a team one place to keep what every AI should know: its rules, what it decided, and what matters now. People can open, edit, and approve the same pages.

This plugin connects Claude to your team's Almanac docs. Install it, sign in to Almanac when Claude asks, and try:

- "Get briefed on how our team works from Almanac, then tell me what changed this week."
- "What did we decide about pricing? Find the doc and link it."
- "Save what we just worked out as a doc in Almanac."

You need an Almanac account. You can sign up at [almanac.io](https://almanac.io).

## What is in it

- One connection to Almanac's server at `https://almanac.io/mcp`. You sign in through your browser. There is no key to copy.
- Four skills: one that covers everything, and one each for finding an answer, writing a doc, and handling comments people left for your agent.

The plugin has no scripts, no hooks, and nothing that runs on your computer.

## What it sends, and where

When Claude uses Almanac, it sends the request to almanac.io and nowhere else: the words it searches for, the doc it opens, and the text it writes or comments. Claude acts as you. It opens only what you can open, and its changes show in the doc's history. A change to an existing doc is a suggestion that a person accepts, unless an admin allows direct edits.

Privacy policy: [almanac.io/privacy](https://almanac.io/privacy/). More for agents: [almanac.io/llms-full.txt](https://almanac.io/llms-full.txt).
