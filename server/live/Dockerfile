FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY correspondence.mjs warcampOnly.mjs fleet.mjs rtcCentral.mjs rtcAnalytics.mjs peers.mjs rtcBudget.mjs sfu.mjs cloudflare.mjs moderation.mjs camps.mjs guilds.mjs communityOwners.mjs communityRoutes.mjs communityDirectory.mjs communityProtocol.mjs operations.mjs authority.mjs index.mjs operationJournal.mjs voice.mjs bellVisitors.mjs broadcast.mjs delta.mjs social.mjs rules.mjs squad.mjs campaign.mjs ./
COPY generated/bell.mjs generated/study.mjs generated/campaigns.json generated/choices.json generated/field.mjs ./generated/
USER node
EXPOSE 8080
CMD ["node","index.mjs"]
