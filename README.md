# Vishal Portfolio Site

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

## License

Vishal Kaithoju’s original code is available under the [MIT License](LICENSE). Retain the copyright and permission notice when distributing copies or substantial portions.

Third-party code, fonts and icons retain their own licenses. Preserve the bundled notices when redistributing these files.

| Files | Notices |
| --- | --- |
| Caveat, DM Sans, Geist Mono and Pixelify Sans | [Font licenses](assets/fonts/) |
| Geist, React, Three.js, Tailwind CSS, Lucide, Glass and the AI SDK UI components | [Fold notices](fold/licenses/) |
| Interactive demos | [Interactive notices](interactive/licenses.txt) and license comments in the bundles |

Check permissions for any branding, project examples and media you add before publishing. Run `npm test`, `npm audit` and a redacted secret scan of the full Git history before sharing a fork.
