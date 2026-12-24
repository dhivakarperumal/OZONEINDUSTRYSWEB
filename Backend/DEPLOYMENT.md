# GoDaddy cPanel deployment

## Application Manager

1. Upload the contents of this folder to the cPanel application root, for example `/home/ACCOUNT/Ozone`. Keep `index.js`, `package.json`, and `package-lock.json` at that root.
2. In **Setup Node.js App**, select Node.js 24 if the account offers it, set the application root to `Ozone`, the startup file to `index.js`, and the mode to **Production**.
3. Configure the environment variables listed in `.env.example` in the Application Manager. Use the actual database credentials and a private random `JWT_SECRET` of at least 32 bytes. Never upload `.env.example` as `.env` or put production credentials in the ZIP.
4. Use the port assigned/provided by Passenger. This application intentionally has no production port fallback; it exits with a clear startup error if production `PORT` is missing or invalid. Do not select or hardcode port 5000 for production. The development-only fallback is 5000.
5. In the application root, run `npm install --omit=dev` using the cPanel-provided Node environment. Confirm `npm ls dotenv` shows the installed production dependency.
6. Restart the application from **Setup Node.js App** after installing packages or changing environment variables. Make sure only one cPanel Node.js application points to this application root and startup file.
7. Test `https://ozoneindustrys.com/api/health`. It should return JSON with `status: "ok"` and the configured environment. To test MySQL connectivity, use `/api/health/db`; it returns HTTP 503 without exposing database settings when the database is unavailable.

## Domain routing

The Node application serves the API, `/banners`, `/videos`, and `/uploads`; the Vite development proxy is not used in production. Configure the domain's Apache/Passenger routing so requests for all four path groups reach this application and are not rewritten to the frontend SPA's `index.html`. The frontend should serve the built app at `/`; its page routes are URL fragments and do not need server-side routing. cPanel's Application URL and the site's existing `.htaccess` rules determine this routing; coordinate with GoDaddy support if the account does not allow path-based Passenger routing. Verify that each path returns API/media content rather than the frontend HTML after deploying.

The frontend uses hash-based routes, such as `https://example.com/#/products`. The browser sends only `/` to the server when opening or refreshing one of these routes, so the server does not need SPA fallback rules for frontend pages. Do not use clean frontend paths such as `/products` unless the web server is configured to redirect or rewrite them to the frontend entry point.

## Environment variables

Required:

- `PORT`: assigned by Passenger / hosting environment.
- `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`: MySQL connection.
- `JWT_SECRET`: private signing key, at least 32 bytes.

Optional:

- `NODE_ENV` (set to `production` in cPanel).
- `FRONTEND_URL`: comma-separated allowed browser origins; defaults already include `https://ozoneindustrys.com` and local Vite development origins.
- `DB_PORT` (defaults to `3306`).
- `DB_CONNECT_TIMEOUT_MS` (defaults to `10000`).
- `JWT_EXPIRES_IN` (defaults to `1h`).

Do not run schema-creation or migration scripts as part of deployment unless separately reviewed and explicitly intended. The normal start command is `npm start`; it does not modify the database schema.
