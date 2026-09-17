# AWS Ubuntu 24.04 deployment

This directory contains the server configuration for the Roommate Project AWS
instance. Nginx accepts public HTTP and HTTPS traffic for
`roommate.o-r.kr` and forwards it to Next.js on `127.0.0.1:3000`. A systemd
timer runs scheduled notification checks independently of page visits.

The server is currently being used for remote development with `npm run dev`.
The systemd application service in this directory is the production-mode
replacement to enable after active development is finished.

## Confirmed server layout

```text
Operating system:        Ubuntu 24.04 on AWS
Login/service user:      ubuntu
Application directory:  /home/ubuntu/roommate_project
Development environment: /home/ubuntu/roommate_project/.env.local
Production environment: /etc/roommate-project.env
Private application URL: http://127.0.0.1:3000
Public HTTP URL:         http://roommate.o-r.kr
Canonical public URL:    https://roommate.o-r.kr
```

Because the application is under `/home/ubuntu`, the supplied systemd services
use `User=ubuntu`, `Group=ubuntu`, and `ProtectHome=false`. Moving the
application to `/srv/roommate-project` under a dedicated service account would
provide stronger isolation, but it is not required for the current server.

## Files

- `nginx-roommate-project.conf.example`: HTTP-to-HTTPS redirect and HTTPS
  reverse proxy for `roommate.o-r.kr`.
- `roommate-project.env.example`: production environment-variable template.
- `roommate-project.service.example`: production Next.js service using
  `npm start`.
- `roommate-project-notifications.service.example`: one scheduled notification
  check.
- `roommate-project-notifications.timer.example`: runs the notification check
  every five minutes.

## Current remote-development mode

Keep `.env.local` while the server is running `npm run dev`. It should contain
development credentials and must remain ignored by Git:

```bash
cd /home/ubuntu/roommate_project
chmod 0600 .env.local
git check-ignore .env.local
git ls-files .env.local
```

`git check-ignore` should identify the file as ignored, while `git ls-files`
should print nothing.

Run the development server only on the private loopback address so Nginx is the
only public entry point:

```bash
cd /home/ubuntu/roommate_project
npm run dev -- --hostname 127.0.0.1 --port 3000
```

The project's `allowedDevOrigins` setting includes `roommate.o-r.kr`, allowing
the development server to operate behind the public Nginx origin. Development
mode supports hot reload for normal source changes. Changes to `.env.local`,
`next.config.mjs`, dependencies, or low-level server configuration still
require a restart.

Do not start `roommate-project.service` while `npm run dev` is listening on port
3000. Event-driven notifications continue to work in development mode. Run a
scheduled-notification check manually when needed:

```bash
cd /home/ubuntu/roommate_project
npm run notifications:run
```

The seeded notifications are sufficient for a presentation; the timer is only
needed to continuously generate deadline and reassignment reminders.

### Optional: run the notification timer during development

The notification timer can run alongside the manually started development
server. First create `/etc/roommate-project.env` as described below and give it
the same MongoDB connection and database name as `.env.local`. Then install only
the notification service and timer:

```bash
cd /home/ubuntu/roommate_project
sudo install -o root -g root -m 0644 \
  deployment/ubuntu/roommate-project-notifications.service.example \
  /etc/systemd/system/roommate-project-notifications.service
sudo install -o root -g root -m 0644 \
  deployment/ubuntu/roommate-project-notifications.timer.example \
  /etc/systemd/system/roommate-project-notifications.timer
sudo systemctl daemon-reload
sudo systemctl enable --now roommate-project-notifications.timer
```

Do not enable `roommate-project.service` during this phase because the manual
development server already owns port 3000. If `.env.local` later changes to a
different MongoDB database, update `/etc/roommate-project.env` as well or the
web application and notification timer will operate on different data.

## 1. Verify server prerequisites

Use a system-wide Node.js installation compatible with the installed Next.js
version. The current project requires Node.js 20.9 or newer.

```bash
node --version
command -v node
command -v npm
nginx -v
```

The systemd templates expect Node.js and npm under `/usr/bin`. An `nvm`
installation under `/home/ubuntu/.nvm` is not loaded automatically by systemd
and should be replaced with a system-wide installation before enabling the
services.

The AWS security group and the Ubuntu firewall should allow only the required
public ports: SSH, HTTP, and HTTPS. Port 3000 and MongoDB port 27017 must not be
publicly exposed.

## 2. Create the production environment file

The current `.env.local` is appropriate for development, but the production
services use `/etc/roommate-project.env` as their single authoritative runtime
configuration.

```bash
cd /home/ubuntu/roommate_project
sudo install -o root -g ubuntu -m 0640 \
  deployment/ubuntu/roommate-project.env.example \
  /etc/roommate-project.env
sudoedit /etc/roommate-project.env
```

Replace the MongoDB placeholder and generate a production Better Auth secret,
for example with `openssl rand -base64 32`. Keep:

```dotenv
NODE_ENV=production
MONGODB_DB="roommate_project"
BETTER_AUTH_URL="https://roommate.o-r.kr"
```

URL-encode special characters in a MongoDB username or password before putting
them in `MONGODB_URI`. Keep values quoted as shown in the example so the file is
valid both as a systemd environment file and when loaded by the deployment
shell during a production build. Confirm the final permissions without
printing the secret values:

```bash
sudo chown root:ubuntu /etc/roommate-project.env
sudo chmod 0640 /etc/roommate-project.env
sudo -u ubuntu test -r /etc/roommate-project.env
```

Do not commit `/etc/roommate-project.env`, copy it into the repository, or show
its contents during screen sharing.

## 3. Install dependencies and build for production

Stop the manually running development server before starting the production
service. From the project directory:

```bash
cd /home/ubuntu/roommate_project
npm ci
set -a
. /etc/roommate-project.env
set +a
npm run build
unset NODE_ENV MONGODB_URI MONGODB_DB BETTER_AUTH_SECRET BETTER_AUTH_URL
```

Loading the environment before `npm run build` gives Better Auth the required
build-time configuration without keeping production secrets in the checkout.
The application is a Node.js deployment and must be built and run with
`next build` and `next start`; it is not a static Nginx site.

After the production service has been verified, remove secret-bearing
`.env.local`, `.env.production`, or `.env.production.local` files from the
production checkout. Re-create `.env.local` only when intentionally returning
the server to development mode.

## 4. Create production database indexes

The index command creates indexes only. It does not insert development accounts
or run the seed:

```bash
cd /home/ubuntu/roommate_project
env APP_ENV_FILE=/etc/roommate-project.env /usr/bin/npm run indexes
```

Run it during initial installation and after any release that adds or changes
an application index. Never run `npm run seed` against the production database.

## 5. Install the systemd services

Install the templates under their final unit names:

```bash
cd /home/ubuntu/roommate_project
sudo install -o root -g root -m 0644 \
  deployment/ubuntu/roommate-project.service.example \
  /etc/systemd/system/roommate-project.service
sudo install -o root -g root -m 0644 \
  deployment/ubuntu/roommate-project-notifications.service.example \
  /etc/systemd/system/roommate-project-notifications.service
sudo install -o root -g root -m 0644 \
  deployment/ubuntu/roommate-project-notifications.timer.example \
  /etc/systemd/system/roommate-project-notifications.timer
```

Validate the units before enabling them:

```bash
sudo systemd-analyze verify \
  /etc/systemd/system/roommate-project.service \
  /etc/systemd/system/roommate-project-notifications.service \
  /etc/systemd/system/roommate-project-notifications.timer
```

Then enable the application and timer:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now roommate-project.service
sudo systemctl enable --now roommate-project-notifications.timer
```

Enable the timer, not the notification service. The notification service is a
oneshot process that the timer starts when a check is due. The timer performs
its first check two minutes after boot and then checks every five minutes.
Stable deduplication keys and a unique MongoDB index prevent duplicate deadline
or reassignment reminders.

## 6. Verify the private services

```bash
sudo systemctl status roommate-project.service
curl --fail --show-error http://127.0.0.1:3000

sudo systemctl start roommate-project-notifications.service
sudo systemctl status roommate-project-notifications.service
sudo journalctl -u roommate-project-notifications.service -n 50 --no-pager
sudo systemctl list-timers roommate-project-notifications.timer
```

A successful oneshot notification service finishes and becomes inactive; this
is expected. The journal should report that the scheduled notification check
completed and show processed, skipped, and failed user counts.

Confirm that only Nginx can reach the application port:

```bash
sudo ss -ltnp | grep ':3000'
```

It should show `127.0.0.1:3000`, not `0.0.0.0:3000`.

## 7. Verify the existing Nginx and TLS configuration

The public site already resolves at `roommate.o-r.kr` over HTTP and HTTPS. The
repository example now uses that domain, redirects HTTP to HTTPS, and proxies
HTTPS requests to `127.0.0.1:3000`.

The example uses the conventional Certbot certificate paths:

```text
/etc/letsencrypt/live/roommate.o-r.kr/fullchain.pem
/etc/letsencrypt/live/roommate.o-r.kr/privkey.pem
```

Do not overwrite the working Nginx configuration until those paths have been
compared with the active server configuration:

```bash
sudo nginx -T
sudo nginx -t
```

The active configuration should provide:

- `server_name roommate.o-r.kr`.
- An HTTP-to-HTTPS redirect.
- A valid certificate for `roommate.o-r.kr`.
- `proxy_pass http://127.0.0.1:3000`.
- Forwarded host, client address, and protocol headers.
- A request-body limit of at least 6 MB for the application's 5 MB confirmation
  images and multipart metadata.
- WebSocket upgrade headers, which are especially important during development
  hot reload.

If the repository example matches the installed certificate paths and should
replace the active site, back up the current file first:

```bash
sudo cp /etc/nginx/sites-available/roommate-project \
  /etc/nginx/sites-available/roommate-project.backup
sudo install -o root -g root -m 0644 \
  deployment/ubuntu/nginx-roommate-project.conf.example \
  /etc/nginx/sites-available/roommate-project
sudo nginx -t
sudo systemctl reload nginx
```

Do not configure an Nginx proxy cache for application pages. They contain
session-specific and household-specific data and are rendered at request time.

## 8. Deploy later releases

From the current application directory:

```bash
cd /home/ubuntu/roommate_project
sudo systemctl stop roommate-project.service
git pull --ff-only
npm ci
set -a
. /etc/roommate-project.env
set +a
npm test
npm run lint
npm run build
unset NODE_ENV MONGODB_URI MONGODB_DB BETTER_AUTH_SECRET BETTER_AUTH_URL
env APP_ENV_FILE=/etc/roommate-project.env /usr/bin/npm run indexes
sudo systemctl start roommate-project.service
sudo systemctl start roommate-project-notifications.service
```

Check both logs after every deployment:

```bash
sudo journalctl -u roommate-project.service -n 100 --no-pager
sudo journalctl -u roommate-project-notifications.service -n 100 --no-pager
```

If a deployment fails, fix the reported error before starting the application.
Do not restore an incompatible `.next` directory or run the development seed as
a recovery step.

## Security checklist

- Keep SSH access working before changing the AWS security group or Ubuntu
  firewall.
- Expose only SSH, HTTP, and HTTPS as required.
- Keep Next.js on `127.0.0.1:3000`; do not expose port 3000 publicly.
- Do not expose MongoDB port 27017 to the public internet.
- Keep `/etc/roommate-project.env` owned by `root:ubuntu` with mode `0640` or
  stricter.
- Keep development `.env.local` at mode `0600` and remove it after the
  production transition.
- Back up MongoDB separately from the Git checkout and EC2 instance.
- Do not store TLS private keys, database credentials, or Better Auth secrets
  in Git.
- Keep the EC2 instance, Node.js, MongoDB, Nginx, and system packages updated.
