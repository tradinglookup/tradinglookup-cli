FROM node:22-alpine

LABEL org.opencontainers.image.title="TradingLookup Read-Only Data CLI" \
      org.opencontainers.image.description="Unauthenticated read-only CLI for TradingLookup CC BY 4.0 open financial datasets (market hours, retail CFD loss rates, FOMC calendar, and dataset catalog)." \
      org.opencontainers.image.url="https://tradinglookup.com/data/" \
      org.opencontainers.image.documentation="https://tradinglookup.com/mcp" \
      org.opencontainers.image.source="https://github.com/tradinglookup/tradinglookup-cli" \
      org.opencontainers.image.licenses="MIT" \
      org.opencontainers.image.vendor="TradingLookup"

WORKDIR /app

COPY package.json LICENSE README.md ./
COPY src ./src
COPY bin ./bin

RUN chmod +x /app/bin/tl-cli.mjs

USER node

ENTRYPOINT ["node", "/app/bin/tl-cli.mjs"]
CMD ["--help"]
