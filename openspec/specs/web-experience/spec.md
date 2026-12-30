# web-experience Specification

## Purpose

Gives the web app one recognisable, accessible visual language built around local events, with shared navigation and a distinct identity for each event category.

## Requirements

### Requirement: Consistent visual language

The web app SHALL use one shared set of colour, type and control styles on all Member and admin pages.

#### Scenario: Move between pages

- **WHEN** a visitor moves between the landing, join and sign-in pages
- **THEN** each page shows the same header, typeface and control styles

#### Scenario: Open an admin page

- **WHEN** a platform administrator opens an admin page
- **THEN** it uses the same typeface, controls and neutral colours, without category artwork

#### Scenario: Romanian place names

- **WHEN** a page shows a name such as "Timișoara"
- **THEN** every character appears in the shared typeface

### Requirement: Shared Member navigation

Every Member page SHALL show a header that links to the landing page and offers the navigation that fits the visitor's session.

#### Scenario: Signed-out visitor

- **WHEN** a signed-out visitor opens a Member page
- **THEN** the header offers Sign in and Join

#### Scenario: Signed-in member

- **WHEN** a signed-in member opens a Member page
- **THEN** the header offers their profile and Sign out

#### Scenario: Session changes

- **WHEN** a member signs in, signs out, deletes their account or is sent to sign-in because their session ended
- **THEN** the header shows the navigation for the new state without a manual page reload

### Requirement: Category identity

The web app SHALL give each initial event category a distinct colour and illustration, always shown with the category name. Category colour MUST NOT be used to signal errors, status or selection.

#### Scenario: View categories

- **WHEN** a visitor opens the landing page
- **THEN** all seven initial event categories appear, each with its own colour, illustration and name

#### Scenario: Error message

- **WHEN** a form shows an error or success message
- **THEN** its colour is not one of the category colours and its text states the outcome

### Requirement: Open communities on the landing page

The landing page SHALL list the supported communities.

#### Scenario: Communities are open

- **WHEN** a visitor opens the landing page and supported communities exist
- **THEN** the page lists each community's name

#### Scenario: No communities yet

- **WHEN** a visitor opens the landing page and there are no supported communities
- **THEN** the page says that no local communities are open yet

#### Scenario: Communities cannot be loaded

- **WHEN** the supported communities cannot be loaded for a signed-out visitor
- **THEN** the rest of the landing page still appears, with a message in place of the list

### Requirement: Community-visible events stay private

The landing page MUST NOT show real event data to signed-out visitors.

#### Scenario: Signed-out visit

- **WHEN** a signed-out visitor opens the landing page
- **THEN** they see categories and supported communities, and no event details

### Requirement: Display name preview

The join page SHALL preview the entered display name on a name tag as the registrant types.

#### Scenario: Type a display name

- **WHEN** a registrant types in the display name field
- **THEN** the name tag shows the same text

#### Scenario: Empty display name

- **WHEN** the display name field is empty
- **THEN** the name tag shows a placeholder

#### Scenario: Longest display name

- **WHEN** a registrant enters a display name of the maximum length without spaces
- **THEN** the whole name stays inside the name tag

### Requirement: Responsive pages

The web app SHALL remain usable at 375px width.

#### Scenario: Phone width

- **WHEN** a page is opened at 375px width
- **THEN** its content fits without horizontal page scrolling

### Requirement: Accessible pages

The web app SHALL be usable by keyboard and SHALL have contrast that meets WCAG 2.2 AA.

#### Scenario: Keyboard use

- **WHEN** a visitor tabs through a page
- **THEN** every control is reachable and shows a visible focus indicator

#### Scenario: Text contrast

- **WHEN** text appears on the white ground, a dark surface or a category colour
- **THEN** its contrast ratio meets WCAG 2.2 AA

### Requirement: Reduced motion

Any animation MUST respect the visitor's reduced-motion preference.

#### Scenario: Reduced motion is on

- **WHEN** a visitor who prefers reduced motion opens a page
- **THEN** content appears in its final state without movement
