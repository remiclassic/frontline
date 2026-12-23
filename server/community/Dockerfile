FROM node:24-alpine
WORKDIR /game
COPY live/ ./live/
COPY community/host.mjs community/moderation.mjs ./community/
ENV BIND_HOST=0.0.0.0 COMMUNITY_OPERATOR_KEY_FILE=/config/operator.key
USER node
EXPOSE 8190
HEALTHCHECK --interval=30s --timeout=4s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8190)+'/health').then(r=>process.exit(r.ok?0:1))"
ENTRYPOINT ["node","community/host.mjs","/config/host.json"]
