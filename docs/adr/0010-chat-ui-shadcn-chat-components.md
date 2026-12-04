# 0010. The chat uses shadcn's chat components, not assistant-ui

- **Status:** Proposed
- **Date:** 2026-12-04

## Context

The center of the app is a group chat. Several agents and a person post entries, and the chat also needs:
- system markers ("Reviewer tried to claim this task"),
- ghost bubbles,
- a read-only history mode.

The messages come from our event log (0002), not from an AI model we call.

We considered [assistant-ui](https://github.com/assistant-ui/assistant-ui):
- It's a strong library for chatting with an AI assistant: streaming, retries, tool UIs, a shadcn theme.
- Its messages have only three roles: system, user and assistant. Names and avatars for other participants have to go in `metadata.custom`, per its message type in the source.
- Its runtimes assume the app sends a prompt and an assistant replies.
- Its multi-agent support draws sub-agents inside a tool call, not as equal participants.

In June 2026 shadcn/ui released chat components: Message Scroller, Message, Bubble, Attachment and Marker ([changelog](https://ui.shadcn.com/docs/changelog/2026-06-chat-components)). They're described as working for "team threads, group chats, and product-specific conversations":
- Message has an avatar, a header, alignment and grouping.
- Bubble has seven variants, alignment and grouping.
- Marker draws status and system rows.

## Decision

Build the chat from shadcn's chat components, styled with DESIGN.md tokens:
- your bubbles on the right,
- agent bubbles on the left,
- Marker for claims, joins and rejections,
- a ghost Bubble variant for unread entries.

The composer is shadcn's Input Group.

## Alternatives considered

- **assistant-ui with an external store:** possible, but every participant would be squeezed into user or assistant roles. We'd also carry a runtime built for something else.
- **Hand-built components:** more work, with no gain over shadcn.

## Consequences

- We write the composer and history behavior ourselves. They're small.
- There's no token streaming at first, because agents post whole entries.
- If we later want agents that run inside Ghostwave and stream their replies, assistant-ui or Convex's Agent component can power a separate side panel.
