FROM node:22-bookworm-slim@sha256:c88745c2d38bc82ba20d2bdfdb18423b1d2b8968dbcfc6dbae140044ed14b31e AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends chromium-headless-shell=156.0.8078.159-1~deb12u1 fonts-liberation && rm -rf /var/lib/apt/lists/*
WORKDIR /opt/studio
COPY package*.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY *.mjs ./
LABEL careeros.browser="2" careeros.delivery="1" careeros.stable-sort="1"
ENV HOME=/work TMPDIR=/work
USER 65532:65532
ENTRYPOINT ["/usr/bin/timeout","24","node","/opt/studio/worker.mjs"]

FROM node:22-bookworm-slim@sha256:c88745c2d38bc82ba20d2bdfdb18423b1d2b8968dbcfc6dbae140044ed14b31e AS pages
WORKDIR /fixture
ENV NEXT_TELEMETRY_DISABLED=1
COPY next/package*.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY next/ ./
RUN node node_modules/next/dist/bin/next build --webpack

FROM runtime
COPY --from=pages /fixture/out/products /opt/studio/products
