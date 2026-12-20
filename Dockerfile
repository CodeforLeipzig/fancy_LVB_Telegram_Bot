FROM cgr.dev/chainguard/node:latest
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm install
COPY . .
ENTRYPOINT [ "npm" ]
CMD [ "run", "start" ]
