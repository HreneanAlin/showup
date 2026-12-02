# Local Event Network

The Local Event Network connects people through in-person activities in their local area. Its core purpose is making it easy to discover, join, host, and coordinate events.

## Language

**Event-first network**:
A social network whose primary value is participation in and coordination around in-person events. Social interaction supports the event lifecycle rather than acting as a separate feed.
_Avoid_: Social media app with events

**Local audience**:
People using the network within a defined local area, rather than a single worldwide undifferentiated community.
_Avoid_: Global audience

**Local community**:
A named city or metropolitan area that groups the local audience and its discoverable events. A member has one home local community at a time.
_Avoid_: Radius, neighborhood

**Host**:
A signed-in member who creates and is accountable for an event.
_Avoid_: Organizer, event owner

**Public event**:
An event that is discoverable within its local community and open to RSVP by eligible members.
_Avoid_: Private event, invite-only event

**RSVP**:
A member's visible expression of intended attendance at a public event.
_Avoid_: Bookmark, save

**Interested**:
An RSVP state indicating that a member is considering an event but is not counted as expected attendance.
_Avoid_: Going

**Going**:
An RSVP state indicating that a member intends to attend an event and is counted as expected attendance.
_Avoid_: Interested

**One-off event**:
An event with one scheduled occurrence, rather than a repeating schedule or series.
_Avoid_: Recurring event, event series

**Event discussion**:
The shared conversation attached to one event, where members ask questions and a host posts updates.
_Avoid_: Feed, global discussion

**Member profile**:
A persistent representation of a member containing a display name, short bio, and local-community affiliation. Profile images are outside the initial product scope.
_Avoid_: Anonymous identity, event-specific identity

**Venue**:
A specific, publicly visible place or meeting point for a public event.
_Avoid_: Hidden location

**Capacity**:
An optional maximum number of members who may be marked Going for an event.
_Avoid_: Waitlist

**Full event**:
An event whose Capacity has been reached and therefore cannot accept another Going RSVP.
_Avoid_: Waitlisted event

**Attendee list**:
The public list of members marked Going to a public event. Interested RSVPs are not part of this list.
_Avoid_: Interest list

**Report**:
A member's submission flagging an event, event discussion message, or member profile for platform review.
_Avoid_: Flag, complaint

**Event notification**:
An in-app and email message about a change or host update to an event a member marked Going.
_Avoid_: Marketing email

**Event lifecycle**:
The host-controlled progression of an event, including its creation, editing, cancellation, and completion.
_Avoid_: Event administration

**Event category**:
One platform-defined classification selected by a host for an event to support browsing and filtering.
_Avoid_: Tag, label

**Supported community**:
A local community that the platform has created and maintains for member affiliation and event discovery.
_Avoid_: User-created city

**Text-only content**:
Event, profile, and discussion content that excludes uploaded images and other member-provided media.
_Avoid_: Media content

**Event schedule**:
An event's required local start date and time, plus its optional local end date and time, interpreted in its local community.
_Avoid_: All-day event

**Venue detail**:
The venue name together with a street address or meeting-point text supplied by a host. It is not a map or geocoded place record.
_Avoid_: Map location

**Verified member**:
An adult member whose email address has been verified through passwordless email sign-in.
_Avoid_: Anonymous user, social-login user

**Platform administrator**:
A platform-appointed authority who reviews reports and may remove violating content or accounts.
_Avoid_: Volunteer moderator, community moderator

**Cancelled event**:
An event the host has ended before its scheduled start while preserving its record and notifying members marked Going.
_Avoid_: Deleted event

**RSVP reminder**:
An event notification sent immediately after a member marks Going and again roughly 24 hours before the event.
_Avoid_: Marketing reminder

**Participant**:
A member who has RSVP'd Interested or Going to an event and may post in its Event discussion.
_Avoid_: Viewer

**Block**:
A member-controlled boundary that hides another member's profile and discussion messages from the blocking member.
_Avoid_: Report

**Upcoming-event browse**:
The chronological listing of future events in a local community, filterable by event category and date.
_Avoid_: Personalized feed, ranked feed

**Event draft**:
An unpublished event visible only to its Host until it is explicitly published.
_Avoid_: Public event

**Material event change**:
A change to an event's schedule, venue detail, capacity, or cancellation that notifies members marked Going.
_Avoid_: Title edit, description edit

**RSVP withdrawal**:
A participant removing their RSVP before an event starts. Changing to Going still requires available capacity.
_Avoid_: Cancellation

**Past-event history**:
The public retained record of completed and Cancelled events.
_Avoid_: Deleted event history

**Community-visible**:
Visible only to verified members whose home local community is the event's local community. It is not visible on the public web or across communities.
_Avoid_: Internet-public, cross-community visible

**Host attendance**:
The Host's automatic Going RSVP for their event, which is included in its Capacity.
_Avoid_: Capacity-exempt host

**Initial event categories**:
The platform-defined categories Arts & Culture, Food & Drink, Fitness & Outdoors, Games & Hobbies, Learning & Networking, Music & Nightlife, and Community & Volunteering.
_Avoid_: Free-form categories

**Email preference**:
A member's control over optional event-update and RSVP-reminder emails. Cancellation emails for events they marked Going are always sent.
_Avoid_: Cancellation-email opt-out

**Event community**:
The local community in which an event is published. It is fixed even if its Host later changes home local community.
_Avoid_: Host's current community

**Former-community commitment**:
An event a member hosts or has RSVP'd to in a former home local community; the member retains access until the event is completed or Cancelled.
_Avoid_: Stranded commitment

**Single-host event**:
An event administered by exactly one Host, who is solely accountable for its lifecycle.
_Avoid_: Co-hosted event

**Free event**:
An event that can be joined without platform payments, tickets, refunds, or external-ticket links.
_Avoid_: Paid event, ticketed event

**Completed event**:
An event whose scheduled end has passed and whose Event discussion is read-only. It has no ratings, reviews, photo sharing, or other post-event social features.
_Avoid_: Post-event feed

**Event search**:
A title-keyword search across upcoming events in a member's home local community.
_Avoid_: Personalized search
