# Portfolio starter

A personal website with a project gallery, interactive design demos, a canvas theme transition, and a drawboard. The sample profile and abstract media are placeholders.

## Run locally

Use Node.js 24 and npm. No cloud account or environment file is needed.

```sh
npm ci
npm test
npm start
```

Open http://127.0.0.1:4178. The local server listens on loopback and saves drawings in a separate PortfolioStarter folder in your home or local app data directory. To override the file path, set PORTFOLIO_GUESTBOOK to a path outside this repository. Use test drawings only.

## Make it yours

- Edit the profile, education and contact sections in `index.html` and the contact links in `main.js`. Update page titles and share metadata throughout the HTML files.
- Replace the examples in `work.js`, `projects/`, and `studio/stories.js`. Several links point to real public demos and repositories for reference.
- Replace the sample files in `assets/` with your own cleared images and videos. Keep the paths or update their references. Check screenshots for personal details and inspect file metadata.
- The UI examples in `interactive/` and `fold/` include prebuilt browser bundles. This snapshot does not include the separate component development workspace. The checked-in bundles run without a build step.

## Optional hosting

Serve from the domain root. The pages use absolute asset paths. For Vercel use the Other preset with no build command. Static hosting alone does not provide the drawing API.

For persistent drawings, create a dedicated private Cloudflare R2 bucket. Configure the two variables shown in `.env.example` as server settings for `api/drawings.js`. Use a bucket-scoped read/write credential and an exact HTTPS origin without a trailing slash. Unconfigured writes are rejected. Do not reuse credentials or storage between environments. Drawings and names are publicly readable by design. Plan moderation, retention and rate limits before enabling public submissions.

The optional `worker/` example needs a separate D1 binding called VIEWS and a SITE_ORIGIN variable. It is not connected by default. No production analytics, storage data or import tools are included.

## Before public release

Choose a license for the original code and check redistribution rights for the bundled components, project descriptions, fonts and logos. Keep the notices in `assets/fonts/`, `fold/licenses/`, `interactive/licenses.txt` and source headers. This review copy does not grant a new license.

Run `npm test`, `npm audit`, and a redacted secret scan on the full Git history. Keep the repository private until those checks and the content review are complete.
