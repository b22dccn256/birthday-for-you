FROM node:22.5.1 AS node
FROM ubuntu:24.04
ENV DEBIAN_FRONTEND=noninteractive
COPY --from=node /usr/local/ /usr/local/
RUN apt-get update -qq && apt-get install -y --no-install-recommends ca-certificates curl git unzip xz-utils zstd libstdc++6 fonts-liberation && curl -fLsS --retry 3 https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb -o /tmp/google-chrome.deb && apt-get install -y --no-install-recommends /tmp/google-chrome.deb && google-chrome --version && node -v && npm -v
RUN mkdir -p /opt/hostedtoolcache/node/22.5.1/x64 && ln -s /usr/local/bin /opt/hostedtoolcache/node/22.5.1/x64/bin && touch /opt/hostedtoolcache/node/22.5.1/x64.complete
