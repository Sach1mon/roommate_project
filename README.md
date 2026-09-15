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
The user can also see up to 20 of their current-week activities, combining approved chore completions and roommate reviews they submitted, ordered from the most recently approved activity.
#### Admin page
Admin page has admin dashboard with pending rating requests and finished chores pending for review. Both pending rating requests and pending chore reviews have accept and decline buttons. Declining a rating request sets its status to resolved, declining a chore completion sends a notification to a user with reason for declining (admin input).
The administrator can see a separate current-week activity list for every household member, with up to 20 of each member's most recently approved chore completions and submitted roommate reviews.
Accepting a rating or chore request opens a rating form:
    - for user ratings: the rating is pre-filled from request with an option to change it as admin sees fit, it also has a comment input box which is also pre-filled from user rating request.
    - for chore rating the window is the same but the fields are empty by default and admin has to manually choose the rating and enter the message.
After the rating form is filled the results are saved to DB and user rating is recalculated based on the received points.
#### Settings page
Settings page has two main sections: settings to change user email and password, and toggle notifications section.

## Deployment

The pre-deployment guide and configuration templates for an Ubuntu server with
Nginx and systemd are in
[`deployment/ubuntu/README.md`](deployment/ubuntu/README.md).
