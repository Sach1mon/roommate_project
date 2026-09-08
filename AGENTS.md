<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project Constraints
## Work Principles
- Do not write css for the project, use simpledotcss instead
- Keep the structure simple, do not overcomplicate things
- Follow the project structure written in this file, when in doubt, ask me instead of guessing
- Out-of-scope changes/new dependencies: Approval required after reporting the reason and scope.
- Units of work: Always git commit/push after completion and verification.
- Code writing: Write explicitly so that even beginners can understand; avoid excessive abbreviations and unnecessary abstractions, hierarchies, or libraries.
- Directive comments: Interpret them as work guidelines and incorporate them as much as possible.

## File Structure
- Dedicated functions/components: Place them in the corresponding file or within the same route/function directory.
- Long files: Separate them into files with names that reveal their role.
- `/components`: Place only UI elements reused across multiple pages/functions.
- `/lib/utils/`: Place only pure utilities reused across multiple locations according to their role.

## Components and UI
- React Hooks: `useState`, `useEffect`, `useRef`, `useActionState` are standard; use other Hooks only after reporting the reason and alternatives and obtaining approval.
- Client Components: Separate only the minimum areas requiring browser events, local state, and immediate UI responses.
- Layout: Directly write the corresponding route structure in `layout.js`
- Layout Prohibited Items: External injection, unnecessary abstraction, complex composition, empty components

## Rendering and Data Flow
- `page.js` default export: `async` Server Component
- Rendering at Request Time: Call `await connection()` at the beginning of the component
- Server Processing: DB query, authentication, initial data preparation, UI rendering
- Code Flow: page or action → lib → DB
- Route Handler API: Implement only when actually needed, such as for external clients or webhooks
- Prohibited Uses: SSG, ISR, PPR, complex caching, custom-configured Streaming
- Loading UI: Simple route-unit `loading.js` is allowed

## Input and URL
- Server Action Forms: Default to `<form action={serverAction}>` in the Server Component
- Input/Data Modification: Centered on `<form>` and Server Action
- Server Action Validation: Re-validate Session, Authorization, and Input Values
- URL Path Values: Use `params`
- Search, Filter, Page Navigation: Use Query String and `searchParams`; avoid managing duplicate local state
- Change DB Lookup Conditions: Pass via `params` or `searchParams` in the URL to re-execute starting from the Server Component

## Authentication and DB
- Login/Authentication: Use Better Auth
- Development DB Initialization/Initial Data: Manage only in `/scripts/seeds.js`
- MongoDB Lookup: Restrict Props between components to mandatory items and query directly from the Server Component that uses the data
- Use `ObjectId()` as Foreign Key: Store as a String in the DB. Exclude from Better Auth-managed collections
- Pass data directly after `DB.find()` without overriding `.map()` as much as possible

## Verification
- Completion Verification: Run basic unit tests and lint
- Key Features: Verify directly via browser or API requests

# Project structure
The project has the following features:
- **Chores management**: Chores are created by admin and contain of weekly and monthly chores. When user completes an assigned chore they must upload a confirmation picture. Completed chores are assesed by admin.
- **User ratings**: each user has a rating which changes based on other reviews and chores completion assessment.
User rating is a value between 0 and 100, starting value is 50.
a) Other users can send reviews for each other, such reviews are limited to once every week. Sent reviews are checked and approved or declined by admin.
b) Admin also evaluates and rates each user's completed chores.
Evaluation is done by assigning a 1 to 10 points rating which is then calculated into user rating. The current formula is `(user points + (received points * 10)) / 2`.
- **Notice Board**: used for communication
- **Notification system**: users and admins can receive bell notifications that they can opt out of in the settings. 
The notifications are as follows:
    - User: chores deadline notifications, rating change, notifications about admin approved rating requests and chore completion reviews
    - Admin: reminder to reassign chores, new user rewiew pending, user chore completion
    - Both user and admin can receive notifications about new posts, new comments on their posts and notifications about being mentioned with `@username` (mentions notifications cannot be turned off)
## Pages
### Header
header is shown on each page and contains links to Dashboard, My Page, and Notice Board. It also has a notification bell icon that opens a notification list pop-up, and a profile badge that opens a menu on click. The menu has settings and log out buttons.
### Signup/Login page
(Signup and login are handled by 'better auth')
A welcome screen, Signup form with "Already signed up? Login" link that changes the form to login form
After login, redirect to Dashboard page.
If user has no connected households, call "create household" and "join household" buttons
Household creation form has a household name field that is mandatory, user created the household gets admin privileges for this household. 
Joining household requires entering household id.
### Dashboard
Dashboard shows household information:
- House rules
- Household members, including admin
- Weekly chores
- Monthly chores
- Notice board (posts, comments). It is possible to tag users with '@username', which sends a notification to the tagged user. Notice board on dashboard shows 5 recent posts and their comments count. Clicking on a post redirects to the Notice Board page.
### Notice Board
A simple blog-like page, users can create posts and leave comments, also tag users they want to address
### My Page
#### User page
User has a personal chores dashboard that shows chores assigned to that user. When user completes the task they can click "Finished" button which calls for an image upload. When the image uploaded the task shows up on the admin page for confirmation and rating.
#### Admin page
Admin page has admin dashboard with pending rating requests and finished chores pending for review. Both pending rating requests and pending chore reviews have accept and decline buttons. Declining a rating request sets its status to resolved, declining a chore completion sends a notification to a user with reason for declining (admin input).
Accepting a rating or chore request opens a rating form:
    - for user ratings: the rating is pre-filled from request with an option to change it as admin sees fit, it also has a comment input box which is also pre-filled from user rating request.
    - for chore rating the window is the same but the fields are empty by default and admin has to manually choose the rating and enter the message.
After the rating form is filled the results are saved to DB and user rating is recalculated based on the received points.
#### Settings page
Settings page has two main sections: settings to change user email and password, and toggle notifications section.