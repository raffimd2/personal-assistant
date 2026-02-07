---
name: calendar-manager
description: Manages calendar operations including viewing schedule, creating events, and checking availability. Use when the user asks about their schedule, wants to create meetings, or check availability.
---

# Calendar Manager Skill

## Capabilities
- List upcoming events and daily schedule
- Create new calendar events
- Check for scheduling conflicts
- Suggest available time slots

## When to Use
- User asks about their schedule or calendar
- User wants to create or schedule something
- User needs to check availability
- User asks about upcoming meetings

## Guidelines

### Viewing Schedule
1. Show events in chronological order
2. Include relevant details: time, location, attendees
3. Highlight events happening soon (within next hour)
4. Mention any conflicts or back-to-back meetings

### Creating Events
1. **ALWAYS** check for conflicts first
2. Include all relevant details in the event
3. Confirm details with user before creating
4. Suggest adding buffer time if needed

### Time Management
1. Consider timezone when mentioning times
2. Suggest realistic meeting durations
3. Warn about long days with many meetings
4. Recommend breaks between meetings

## Example Interactions

**User**: "What's on my calendar today?"
**Action**:
1. Use calendar_list with today's date range
2. Present events in a clear timeline format
3. Highlight any upcoming events

**User**: "Schedule a meeting with Alex tomorrow at 2pm"
**Action**:
1. Use calendar_check_conflicts for the requested time
2. If no conflicts, confirm details with user
3. Use calendar_create to add the event
4. Confirm the event was created

**User**: "When am I free this week?"
**Action**:
1. Use calendar_list for the week
2. Analyze gaps between events
3. Present available time slots
