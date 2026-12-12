Hand off a task to a new thread on any model in one click, and keep every continuation under the thread it
continues.

## What you get

- A **Handoff** button in every thread's composer. It lists the models of every provider installed on the
  thread's machine, for example Claude Code and Antigravity. Pick one, and your draft starts a new thread on
  that model in the same environment, and bb opens it.
- Handoffs nest level by level: a continuation sits under the thread it continues, whether it came from the
  button or from bb's own **Hand off to new thread**, and a chain of handoffs keeps its depth.
- A continuation never wakes the earlier thread's agent: its parent notifications are off.

## How it works

bb records the source of a handoff only in the new thread's first message, `Continue from @thread:<id>`. The
button sends the same first message followed by your draft. When that message appears, the plugin makes the
source the new thread's parent. bb itself places a handoff of a root thread at the top level and a handoff of a
nested thread next to its source; the plugin moves both under the source. It handles each thread once, so a
thread you move later stays where you put it. Threads handed off while the plugin was off are nested when it
starts.

It does not move a handoff when its source is archived or when the handoff has some other parent. Such a
handoff still gets its parent notifications turned off, including one another plugin created with them on.

Archiving or deleting a thread also archives or deletes every thread nested under it, at any depth, as for any
bb parent.

## Limits of the button

- The draft must not be empty, and attachments are not carried over: remove them or use bb's own handoff.
- The new thread keeps the current thread's permission mode and starts with the chosen model's default
  reasoning level.
- A provider that is not installed on the thread's machine, or whose models fail to load, is not listed.
