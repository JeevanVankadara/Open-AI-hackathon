# Tomato Live development instructions

## Backend layout

Place backend files in the existing folders directly under `backend/`. Keep the singular, lowercase `<feature>.<role>.js` naming convention within each folder. Put new backend code under `src/` only if the user explicitly asks for it.

```text
backend/
├── config/
│   └── db.js
├── controllers/
│   └── user.controller.js
├── models/
│   └── user.model.js
├── routes/
│   └── user.routes.js
├── utils/
├── server.js
├── package.json
└── .env
```

- Routes register endpoints and attach validation and middleware. Controllers handle HTTP requests and responses. Model files hold feature-specific database queries. If a feature needs dedicated service, validation, or middleware files, place those folders directly under `backend/` and keep the same naming convention.
- Keep `server.js` as the backend entry point and shared database configuration in `config/db.js`. Use `utils/` for helpers shared across features. Keep `.env` local and out of Git.

## Code style

Follow the [University of Washington CSE 154 Node.js/Express Code Quality Guide](https://courses.cs.washington.edu/courses/cse154/codequalityguide/node/) alongside the layout above and the hackathon's API contract.

- Keep code simple and clear. Use descriptive names, small functions, and direct control flow. Extract helpers when they remove meaningful duplication or make the code easier to read.
- Put imports or `require` calls at the top. Use `camelCase` for variables and functions, `UPPER_SNAKE_CASE` for module constants, and `const` for bindings that stay fixed. Put private helpers below the main functions that use them.
- Keep comments sparse. When a comment helps, place it above the function or related group of API handlers. Explain the purpose or a rule that the code does not make obvious.
- Use path parameters for resource IDs and query parameters for optional filters. Validate inputs at the HTTP boundary. Pass the values a service needs instead of passing Express `req` or `res` objects.
- Give each request one response with the correct status and content type. Use the shared error format and error middleware. Give useful messages for invalid inputs and keep internal error details out of responses. Keep the OpenAPI docs at `/docs` aligned with the endpoints.
- Prefer `async`/`await` for asynchronous work and handle failures at the appropriate boundary. Use asynchronous file operations in request handlers and read files only when needed.
- Use Prisma for database access. Parameterize any raw SQL. Reuse the shared Prisma client and release database resources according to their lifecycle.
- Run the project's lint checks when available. When asked to explain code, use plain language. Start with what the code does, then walk through the main steps and give a short example when it helps.
