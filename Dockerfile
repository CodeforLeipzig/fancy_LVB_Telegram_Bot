FROM cgr.dev/chainguard/node:latest
# Chainguard images run as non-root with no writable $HOME; npm needs one for its cache/logs
ENV HOME=/tmp
WORKDIR /usr/src/app
COPY --chown=65532:65532 package*.json ./
RUN npm install
COPY --chown=65532:65532 . .
ENTRYPOINT [ "npm" ]
CMD [ "run", "start" ]
