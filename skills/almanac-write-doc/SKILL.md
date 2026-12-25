---
name: almanac-write-doc
description: Write a plan, spec, decision, meeting notes, or report as a doc in the team's Almanac workspace, or suggest an edit to an existing doc. Use when the user says "write this up as a doc", "put this in our docs", "save these notes for the team", "update the roadmap doc", or asks for a document other people will read.
---

# Write a doc in Almanac

1. Find where it belongs: `list_folder` (no folder for the top of the workspace) or `search_docs` for a doc that already covers it.
2. New doc: `create_doc` with a clear title, the folder id, and the markdown. Without a folder it lands in the Inbox, where Almanac files it.
3. Changing a few words, or adding a line under a heading: `edit_doc`, with the exact words from `read_doc`. Rewriting a doc: `read_doc` first, then `write_doc` with the whole new markdown, the `base` from that read, and a few words of `why`. Read every part of a long doc before rewriting it. Unless an admin lets you edit directly, the change becomes a suggested edit a person accepts; say so.
4. If `write_doc` says the doc changed since your read, `read_doc` again, redo the change on the new text, and write again.
5. `open_doc` to show the person the result, and give them its Almanac link.

Write for people: plain words, the answer first, short sections. Never paste secrets into a doc.
