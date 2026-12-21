FROM oven/bun:1-alpine
WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

COPY drizzle.config.ts tsconfig.json ./
COPY src ./src

EXPOSE 3000
CMD ["sh", "-c", "bun run db:migrate && bun run start"]
