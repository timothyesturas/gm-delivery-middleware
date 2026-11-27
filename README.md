# GM Delivery Middleware

A courier-independent delivery integration middleware built with
Node.js, Express, TypeScript, and PostgreSQL.

## Technology Stack

- Node.js
- Express
- TypeScript
- PostgreSQL
- pg
- Zod
- Pino
- Vitest
- Docker

## Architecture

The project follows Clean Architecture principles.

- `domain`: Business entities and contracts.
- `application`: Use cases and application workflows.
- `infrastructure`: Database and courier integrations.
- `presentation`: HTTP routes, controllers, and middleware.
- `shared`: Common utilities and errors.
- `config`: Application configuration.

## Setup

Install dependencies:

```bash
npm install
```

Configure environment variables:

```bash
Copy-Item .env.example .env
```

Update the database credentials in `.env`.

Start PostgreSQL:

```bash
docker compose up -d postgres
```

Run the application in development mode:

```bash
npm run dev
```

Build the application:

```bash
npm run build
```

Run tests:

```bash
npm test
```

## API Base Path

`/api/v1`

## License

Private project.
