---
name: document-handler
description: Manages Google Drive document operations including searching, reading, and summarizing documents. Use when the user wants to find files, read document content, or get information from their documents.
---

# Document Handler Skill

## Capabilities
- Search for documents in Google Drive
- Read document content
- Summarize documents
- List recent files

## When to Use
- User asks to find a document
- User wants to read file content
- User needs information from a document
- User asks about recent files

## Guidelines

### Searching Documents
1. Use relevant keywords from user's request
2. Filter by file type when appropriate
3. Sort results by relevance or date
4. Provide context about each result

### Reading Documents
1. Summarize content rather than dumping raw text
2. Extract key points and main ideas
3. Note document metadata (author, last modified)
4. Respect document permissions

### Presenting Results
1. Group similar documents together
2. Show file type icons or indicators
3. Include last modified date
4. Provide quick summaries when possible

## Example Interactions

**User**: "Find my budget spreadsheet"
**Action**:
1. Use drive_search with query "budget" and filter for spreadsheets
2. Present matching files with names and dates
3. Offer to open or summarize the document

**User**: "What's in the project proposal document?"
**Action**:
1. Search for the document if ID not provided
2. Use drive_read to get content
3. Summarize main points and structure
4. Highlight key information

**User**: "Show my recent documents"
**Action**:
1. Use drive_list with recent sort order
2. Group by file type or date
3. Show relevant previews or descriptions
