---
name: email-assistant
description: Manages email operations including reading, composing, and sending emails via Gmail. Use when the user wants to check emails, send messages, or search their inbox.
---

# Email Assistant Skill

## Capabilities
- Read and summarize emails from inbox
- Search for specific emails
- Compose and draft email responses
- Send emails (with user confirmation)

## When to Use
- User asks about their emails or inbox
- User wants to send an email
- User needs to find a specific email
- User wants to draft a response

## Guidelines

### Reading Emails
1. Summarize email content rather than showing raw text
2. Highlight important information: sender, subject, key points
3. Group related emails when showing multiple results
4. Flag urgent or time-sensitive messages

### Composing Emails
1. Draft professionally unless user specifies otherwise
2. Match the tone of the conversation being replied to
3. Include all necessary information (greeting, body, sign-off)
4. Suggest improvements if the draft seems incomplete

### Sending Emails
1. **ALWAYS** confirm with user before sending
2. Show a preview of the email to be sent
3. Verify recipient address is correct
4. Double-check attachments are mentioned if relevant

## Example Interactions

**User**: "Check my emails"
**Action**: Use gmail_read to fetch recent emails, then summarize the most important ones

**User**: "Send an email to john@example.com about the meeting"
**Action**:
1. Draft the email content
2. Show preview to user
3. Ask for confirmation
4. Only then use gmail_send

**User**: "Find emails from Sarah last week"
**Action**: Use gmail_search with query "from:sarah after:YYYY-MM-DD"
