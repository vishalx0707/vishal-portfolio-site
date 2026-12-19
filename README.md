# Vishal Portfolio Site

An MIT-licensed portfolio starter with project case studies, a motion gallery, interactive UI demos and a drawing guestbook. The profile and artwork are examples you can replace.

**[Try Symbiote](https://symbiote-toggle.vercel.app/) · [Browse the included source](symbiote/) · [Standalone project](https://github.com/vishalx0707/symbiote)**

The sun and moon button runs Symbiote. Tap once to spread the dark theme across the page, then tap again before it finishes to reverse the animation. With reduced motion enabled, the theme switches instantly.

## Run locally

Use Node.js 24 and npm. A regular clone includes Symbiote. You can run the site without a build step, cloud account or environment file.

```sh
git clone https://github.com/vishalx0707/vishal-portfolio-site.git
cd vishal-portfolio-site
npm ci
npm test
npm start
```

Open the [portfolio](http://127.0.0.1:4178/), [Symbiote demo](http://127.0.0.1:4178/symbiote/) or [drawboard](http://127.0.0.1:4178/drawboard/). The preview server listens on loopback. It saves test drawings in `PortfolioStarter/guestbook.json` under your home or local app data directory. Set `PORTFOLIO_GUESTBOOK` to choose a different file outside the repository.

## Use Symbiote on its own

Copy [symbiote.js](symbiote/symbiote.js) and its [MIT license](symbiote/LICENSE) into your project. The module has no runtime dependencies. [TypeScript declarations](symbiote/symbiote.d.ts) and a [complete example](symbiote/index.html) are included.

```html
<style>
  :root { color-scheme: light; background: #fff; color: #141414 }
  :root[data-theme="dark"] { color-scheme: dark; background: #0a0a0a; color: #fafafa }
</style>
<button id="theme" type="button">Dark mode</button>
<script type="module">
  import { symbiote } from './symbiote.js'
  symbiote('#theme')
</script>
```

The portfolio and drawboard share the `portfolio-theme` preference across visits and tabs. The [standalone demo](symbiote/) and [Fold example](fold/symbiote/) use a separate key, `symbiote-theme`, so you can experiment without changing the portfolio.

The included module is based on [Symbiote at cda28b0](https://github.com/vishalx0707/symbiote/tree/cda28b08246424478beb6ab7929fdb42f57bc669). This copy adds two optional hooks. [studio/ink.js](studio/ink.js) uses `createWash` to keep artwork and drawings in their original colors and `onApply` to update the theme icon.

## Make it yours

| What to change | Where to start |
| --- | --- |
| Profile, education and contact links | [index.html](index.html) and [main.js](main.js). Remove the age counter if you prefer to keep your birth date private. |
| Case studies and gallery entries | [work.js](work.js), [projects/](projects/) and [studio/stories.js](studio/stories.js). Some examples link to real projects. |
| Images, fonts and video | [assets/](assets/). Keep the existing paths or update their references. Review metadata and sharing images before publishing. |
| Colors and layout | [styles.css](styles.css) and [studio/spacing.css](studio/spacing.css) |

Update page titles, descriptions and social previews throughout the HTML files. The UI examples in [interactive/](interactive/) and [fold/](fold/) include prebuilt browser bundles. The separate component development workspace is outside this repository.

## Optional hosting

Serve the portfolio from the domain root because it uses absolute asset paths. On Vercel, select the **Other** preset and leave the build command empty. Static hosting alone does not provide the drawing API.

For persistent drawings, create a dedicated private Cloudflare R2 bucket. Set the two server variables from [.env.example](.env.example) for [api/drawings.js](api/drawings.js).

- Set `SITE_ORIGIN` to your exact HTTPS origin without a trailing slash. Unconfigured writes are rejected.
- Set `DRAWBOARD_R2` to the JSON configuration with a bucket-scoped read/write credential. Keep credentials and storage separate for each environment.

**Submitted drawings and names are public.** Plan moderation, retention and rate limits before accepting submissions. The [optional views worker](worker/) needs a separate D1 binding called `VIEWS` and a `SITE_ORIGIN` variable. It is disconnected by default. The repository excludes production analytics, storage data and import tools.

## Contributing

Run `npm test` and `npm audit` before opening a pull request. For theme changes, check that rapid taps reverse the sweep, a reload restores the theme, and reduced motion skips the animation. Include the affected page and browser in bug reports. Before sharing a fork, run a redacted secret scan of the full Git history.

## License

Vishal Kaithoju’s original code, including [Symbiote](symbiote/LICENSE), is available under the [MIT License](LICENSE). Keep the copyright and permission notices when distributing copies or substantial portions.

Third-party code, fonts and icons retain their own licenses. Preserve the bundled notices when redistributing these files.

| Files | Notices |
| --- | --- |
| Caveat, DM Sans, Geist Mono and Pixelify Sans | [Font licenses](assets/fonts/) |
| Geist, React, Three.js, Tailwind CSS, Lucide, Glass and the AI SDK UI components | [Fold notices](fold/licenses/) |
| Interactive demos | [Interactive notices](interactive/licenses.txt) and license comments in the bundles |

Check permissions for any branding, project examples and media you add before publishing.
