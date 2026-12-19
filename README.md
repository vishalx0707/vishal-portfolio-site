# My portfolio

I [posted a clip on X](https://x.com/vishalkaithoju/status/2133641937655910601) of the dark mode toggle I made for [my portfolio](https://vishalkaithoju.com/). A few of you asked if you could steal it. Then someone asked for the whole site, so here you go :)

[![The symbiote spreads across my portfolio from the moon button, then pulls back to reveal light mode.](https://raw.githubusercontent.com/vishalx0707/symbiote/main/assets/preview.gif)](https://vishalkaithoju.com/)

Click the moon in the top right, then click again halfway through. The symbiote crawls back.

If you just want the toggle, I put it in its own repo called [Symbiote](https://github.com/vishalx0707/symbiote). It’s one JavaScript file with no dependencies. It’s also [included here](symbiote/) if you’re cloning the site.

## Run it locally

You’ll need Node.js 24 and npm.

```sh
git clone https://github.com/vishalx0707/vishal-portfolio-site.git
cd vishal-portfolio-site
npm ci
npm start
```

Open [127.0.0.1:4178](http://127.0.0.1:4178/). If you’re wondering who Alex Morgan is, that’s the sample profile. I swapped out my personal details and media for this repo.

Try [leaving yourself a drawing](http://127.0.0.1:4178/drawboard/), then scroll to the bottom of the home page. You’ll see it in your local guestbook.

## Where to start editing

- **About you.** Edit [index.html](index.html) and the contact links in [main.js](main.js). Search the repo for `Alex Morgan` and `hello@example.com` to catch the other pages too.
- **Projects.** Start with [work.js](work.js). The card images and videos are in [studio/projects.js](studio/projects.js), and the case studies are in [projects/](projects/) and [studio/stories.js](studio/stories.js). Some links still go to my projects.
- **Design.** The colors and layout are in [styles.css](styles.css) and [studio/spacing.css](studio/spacing.css). Swap the photos, videos and share previews in [assets/](assets/).

That little age counter next to “Open to work” reads a date from `main.js`. Anyone can see it, so leave the sample date in or remove the `profile-age` span from `index.html` if you’d rather keep your birthday private.

The UI demos in [interactive/](interactive/) and [fold/](fold/) come prebuilt. Their development workspace isn’t included here.

<details>
<summary>How the toggle works on this site</summary>

I wanted the page to go dark without inverting the colors of the artwork or anyone’s drawings. That’s what [studio/ink.js](studio/ink.js) handles. I added two hooks to [this version of Symbiote](https://github.com/vishalx0707/symbiote/tree/cda28b08246424478beb6ab7929fdb42f57bc669). `createWash` looks after the artwork and `onApply` updates the icon when the animation finishes.

The portfolio and drawboard share a saved theme. The [standalone demo](http://127.0.0.1:4178/symbiote/) and [Fold example](fold/symbiote/) share a separate setting.

</details>

## Putting it online

The site uses paths like `/assets/`, so serve it from the root of your domain. On Vercel, choose **Other** and leave the build command empty. A static host works too if you don’t need the guestbook API.

Before you make your fork public, check your media for personal details and scan the Git history for secrets with the output redacted.

<details>
<summary>Saving drawings and counting visits</summary>

Locally, drawings go into `PortfolioStarter/guestbook.json` under your home or local app data folder. To change that, set `PORTFOLIO_GUESTBOOK` to a file outside the repo.

For a live guestbook, create a private Cloudflare R2 bucket and set these two variables on the server for [api/drawings.js](api/drawings.js). See [.env.example](.env.example) for the format.

- `SITE_ORIGIN` is your exact HTTPS origin without a trailing slash. The API rejects writes until you set it.
- `DRAWBOARD_R2` holds the bucket details and a read/write key scoped to that bucket. Use separate buckets and keys for previews and production.

**Anyone can see submitted drawings and names.** Decide how you’ll moderate submissions, limit requests and remove old drawings before opening the guestbook to visitors.

The optional [visit counter](worker/) is off by default. It needs a Cloudflare D1 binding named `VIEWS` and a `SITE_ORIGIN` variable.

</details>

## Contributing

If you spot a bug, let me know which page you were on and which browser you used. For pull requests, run `npm test` and `npm audit`. If you’ve changed the toggle, try reversing it mid-animation and check that it switches instantly with reduced motion on.

## License

My code is [MIT licensed](LICENSE). Feel free to use the whole thing or take the bits you like. Keep the copyright and license notices with the code you reuse.

The [fonts](assets/fonts/), [Fold components](fold/licenses/) and [interactive demos](interactive/licenses.txt) have their own notices. Keep those and the license comments in the bundles too. The GIF above is for demonstration only.
