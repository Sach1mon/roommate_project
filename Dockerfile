FROM ubuntu:24.04

ARG DEBIAN_FRONTEND=noninteractive
ARG NODE_MAJOR=22
ARG MONGODB_MAJOR=8.0

ENV NEXT_TELEMETRY_DISABLED=1

RUN apt-get update \
    && apt-get install --yes --no-install-recommends \
        ca-certificates \
        curl \
        gnupg \
        nginx \
        supervisor \
        tini \
    && mkdir -p /usr/share/keyrings \
    && curl --fail --silent --show-error --location \
        https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key \
        | gpg --dearmor --output /usr/share/keyrings/nodesource.gpg \
    && chmod 0644 /usr/share/keyrings/nodesource.gpg \
    && printf '%s\n' \
        "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/nodesource.gpg] https://deb.nodesource.com/node_${NODE_MAJOR}.x nodistro main" \
        > /etc/apt/sources.list.d/nodesource.list \
    && curl --fail --silent --show-error --location \
        "https://pgp.mongodb.com/server-${MONGODB_MAJOR}.asc" \
        | gpg --dearmor --output "/usr/share/keyrings/mongodb-server-${MONGODB_MAJOR}.gpg" \
    && printf '%s\n' \
        "deb [arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-${MONGODB_MAJOR}.gpg] https://repo.mongodb.org/apt/ubuntu noble/mongodb-org/${MONGODB_MAJOR} multiverse" \
        > "/etc/apt/sources.list.d/mongodb-org-${MONGODB_MAJOR}.list" \
    && apt-get update \
    && apt-get install --yes --no-install-recommends nodejs mongodb-org-server \
    && rm -rf /var/lib/apt/lists/* \
    && rm -f /etc/nginx/sites-enabled/default

RUN useradd --system --user-group --create-home --home-dir /home/roommate roommate

WORKDIR /app

COPY . .
RUN npm ci

RUN BETTER_AUTH_SECRET=docker-build-placeholder-not-used-at-runtime \
        BETTER_AUTH_URL=http://localhost:3000 \
        npm run build \
    && chown -R roommate:roommate /app/.next

COPY deployment/docker/nginx.conf /etc/nginx/conf.d/roommate-project.conf
COPY deployment/docker/supervisord.conf /etc/supervisor/conf.d/roommate-project.conf
COPY deployment/docker/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
COPY deployment/docker/healthcheck.sh /usr/local/bin/healthcheck.sh
COPY deployment/docker/notifications-loop.sh /usr/local/bin/notifications-loop.sh

RUN chmod 0755 \
        /usr/local/bin/docker-entrypoint.sh \
        /usr/local/bin/healthcheck.sh \
        /usr/local/bin/notifications-loop.sh \
    && mkdir -p /var/lib/mongodb /var/log/supervisor \
    && chown -R mongodb:mongodb /var/lib/mongodb

ENV NODE_ENV=production \
    GLIBC_TUNABLES=glibc.pthread.rseq=0 \
    MONGODB_URI=mongodb://127.0.0.1:27017/roommate_project \
    MONGODB_DB=roommate_project \
    NOTIFICATION_INTERVAL_SECONDS=300

EXPOSE 3000
VOLUME ["/var/lib/mongodb"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD ["/usr/local/bin/healthcheck.sh"]

ENTRYPOINT ["/usr/bin/tini", "--", "/usr/local/bin/docker-entrypoint.sh"]
CMD ["/usr/bin/supervisord", "--nodaemon", "--configuration", "/etc/supervisor/supervisord.conf"]
