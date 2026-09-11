# Ubuntu deployment preparation

This directory contains templates for running one Roommate Project application
server on Ubuntu. Nginx accepts public traffic and forwards it to a Next.js
process listening only on `127.0.0.1:3000`. A systemd timer creates scheduled
notifications independently of page visits.

The templates deliberately contain `YOUR_DOMAIN` because the reserved domain
does not point to a server yet. Do not enable the public Nginx site or request a
TLS certificate until the server address and DNS records are available.

## Files

- `nginx-roommate-project.conf.example`: HTTP reverse proxy configuration.
- `roommate-project.env.example`: server-only environment variables.
- `roommate-project.service.example`: long-running Next.js service.
- `roommate-project-notifications.service.example`: one notification check.
- `roommate-project-notifications.timer.example`: runs the check every five
  minutes.

## Expected server layout

The templates use these values consistently:

```text
Application user:       roommate-project
Application directory:  /srv/roommate-project
Environment file:       /etc/roommate-project.env
Private application URL: http://127.0.0.1:3000
```

Changing one of these values requires changing it in every affected template.

## 1. Prepare Ubuntu

Install a system-wide Node.js version that satisfies the version declared by
the installed Next.js package. The current project requires Node.js 20.9 or
newer. Also install Nginx and ensure the server can reach MongoDB.

Create a dedicated service account and application directory:

```bash
sudo useradd --system --user-group --home-dir /srv/roommate-project --shell /usr/sbin/nologin roommate-project
sudo mkdir -p /srv/roommate-project
sudo chown roommate-project:roommate-project /srv/roommate-project
```

Place a clean checkout or release of the application in
`/srv/roommate-project`, then make the service account its owner:

```bash
sudo chown -R roommate-project:roommate-project /srv/roommate-project
cd /srv/roommate-project
sudo -u roommate-project /usr/bin/npm ci
sudo -u roommate-project /usr/bin/npm run build
```

The application is a Node.js deployment and must be built and run with
`next build` and `next start`. It is not a static Nginx site.

## 2. Create the production environment file

Copy the example without committing the real values:

```bash
sudo install -o root -g roommate-project -m 0640 deployment/ubuntu/roommate-project.env.example /etc/roommate-project.env
sudoedit /etc/roommate-project.env
```

Replace every placeholder. Generate a Better Auth secret on the server, for
example with `openssl rand -base64 32`. URL-encode special characters in a
MongoDB username or password before putting them in `MONGODB_URI`.

`BETTER_AUTH_URL` must exactly match the public origin used in the browser. It
will eventually be `https://YOUR_DOMAIN`. For an IP-only test before DNS is
connected, temporarily use `http://SERVER_IP` and restart the application after
changing it.

Neither the environment file nor its secrets belong in Git. The example
contains only placeholders.

## 3. Create production database indexes

The production index command creates only indexes. It does not run the
development seed or insert test accounts:

```bash
cd /srv/roommate-project
sudo -u roommate-project env APP_ENV_FILE=/etc/roommate-project.env /usr/bin/npm run indexes
```

Run this after the initial installation and after a release adds or changes an
application index.

## 4. Install the systemd services

Install the templates under their final unit names:

```bash
sudo install -o root -g root -m 0644 deployment/ubuntu/roommate-project.service.example /etc/systemd/system/roommate-project.service
sudo install -o root -g root -m 0644 deployment/ubuntu/roommate-project-notifications.service.example /etc/systemd/system/roommate-project-notifications.service
sudo install -o root -g root -m 0644 deployment/ubuntu/roommate-project-notifications.timer.example /etc/systemd/system/roommate-project-notifications.timer
sudo systemctl daemon-reload
sudo systemctl enable --now roommate-project.service
sudo systemctl enable --now roommate-project-notifications.timer
```

The application service sends `SIGTERM` and allows up to 30 seconds for a
graceful Next.js shutdown. It restarts after a failure and after a server boot.
The timer performs its first notification check two minutes after the server
boots, then checks again every five minutes.

The notification script is safe to retry. Database uniqueness rules prevent a
chore or reassignment reminder from being inserted twice.

## 5. Verify the private services

These checks do not require public DNS:

```bash
sudo systemctl status roommate-project.service
curl --fail --show-error http://127.0.0.1:3000
sudo systemctl start roommate-project-notifications.service
sudo journalctl -u roommate-project-notifications.service -n 50 --no-pager
sudo systemctl list-timers roommate-project-notifications.timer
```

The application port should not be reachable from the public network. Only
Nginx should connect to port 3000.

## 6. Connect Nginx when the address and domain are ready

After the server receives an IP address:

1. Point the domain's `A` record to its IPv4 address. Add an `AAAA` record only
   if the server also has working public IPv6.
2. Replace `YOUR_DOMAIN` in the Nginx template.
3. Replace `YOUR_DOMAIN` in `/etc/roommate-project.env`.
4. Install and enable the Nginx site:

```bash
sudo install -o root -g root -m 0644 deployment/ubuntu/nginx-roommate-project.conf.example /etc/nginx/sites-available/roommate-project
sudoedit /etc/nginx/sites-available/roommate-project
sudo ln -s /etc/nginx/sites-available/roommate-project /etc/nginx/sites-enabled/roommate-project
sudo nginx -t
sudo systemctl reload nginx
sudo systemctl restart roommate-project.service
```

The Nginx configuration forwards the original host, client address, and
protocol. Those headers and the correct `BETTER_AUTH_URL` are important for
Better Auth. Its 6 MB request limit accommodates the application's 5 MB image
limit plus multipart form metadata.

Once DNS resolves publicly, obtain a TLS certificate using the chosen
certificate-management process and configure Nginx to redirect HTTP to HTTPS.
Then confirm that `BETTER_AUTH_URL` starts with `https://` and restart the app.
The repository does not contain certificate paths because they do not exist
until a certificate is issued on the final server.

Do not configure an Nginx proxy cache for the application pages. They contain
household-specific and user-specific data and are rendered at request time.

## 7. Deploy later releases

For this simple single-server setup, stop the application before replacing its
build output. From the updated application directory:

```bash
sudo systemctl stop roommate-project.service
sudo -u roommate-project /usr/bin/npm ci
sudo -u roommate-project /usr/bin/npm run build
sudo -u roommate-project env APP_ENV_FILE=/etc/roommate-project.env /usr/bin/npm run indexes
sudo systemctl start roommate-project.service
sudo systemctl start roommate-project-notifications.service
```

Check the application and worker logs after each deployment:

```bash
sudo journalctl -u roommate-project.service -n 100 --no-pager
sudo journalctl -u roommate-project-notifications.service -n 100 --no-pager
```

## Security checklist

- Keep SSH access working before enabling an Ubuntu firewall.
- Expose only SSH, HTTP, and HTTPS as required.
- Do not expose Next.js port 3000 directly.
- Do not expose MongoDB port 27017 to the public internet.
- Keep `/etc/roommate-project.env` at mode `0640` or stricter.
- Back up MongoDB separately from the application checkout.
- Do not put TLS private keys, database credentials, or Better Auth secrets in
  the repository.
