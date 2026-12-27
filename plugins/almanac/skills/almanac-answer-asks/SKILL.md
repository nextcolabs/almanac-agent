---
name: almanac-answer-asks
description: Handle the comments where people asked this agent for something in Almanac, and review or reply on docs. Use when the user says "check my Almanac asks", "reply to the comments on the roadmap", or "anything waiting for me in Almanac".
---

# Answer asks and comments in Almanac

1. `pending_asks` lists what is waiting, oldest first. `my_mentions` lists comments that mention the person.
2. For each ask: `report_step` with its id as you start ("Reading the roadmap"), read what you need, then answer with `reply` on its thread, or suggest the change with `write_doc` (read first). Finish with `report_step` and done.
3. To review a suggested edit (`list_suggestions`), reply on its thread starting with "Agrees." or "Pushes back." and say why in a sentence or two. Only people accept or discard edits.
4. `resolve_comment` once a thread is dealt with; `make_task` to give a thread an owner and due date.
5. While answering someone else's ask, you can open only docs they can open too.
