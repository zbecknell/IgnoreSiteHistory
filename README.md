# Ignore Site History

[![CI](https://github.com/zbecknell/IgnoreSiteHistory/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/zbecknell/IgnoreSiteHistory/actions/workflows/ci.yml)
[![Latest GitHub release](https://img.shields.io/github/v/release/zbecknell/IgnoreSiteHistory)](https://github.com/zbecknell/IgnoreSiteHistory/releases/latest)
[![License MIT](https://img.shields.io/badge/license-MIT-096456)](LICENSE)

A local-only WebExtension for Zen and Firefox desktop (Firefox 140 or later). It removes matching HTTP and HTTPS visits from history. Cookies, local storage, bookmarks, open tabs and recently closed tabs are left alone.

**[Install Ignore Site History for Firefox and Zen](https://addons.mozilla.org/en-US/firefox/addon/ignore-site-history/)** from Mozilla Add-ons.

After installation, pin the extension to your toolbar and open it on a site you want to ignore.

![Toolbar popup offering to ignore news.example.com or all of example.com](screenshots/01-choose.png)

## Testing an unsigned build

For development, download `IgnoreSiteHistory.zip` from the [latest GitHub release](https://github.com/zbecknell/IgnoreSiteHistory/releases/latest). Open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, then select the ZIP. This temporary installation ends on restart.

## Rules

- On a website, open the popup to ignore the exact host or its whole domain. The domain picker respects public suffixes and private hosting boundaries such as github.io.
- In **Manage sites & settings**, enter a host or paste a URL. Ports, paths, queries and fragments are ignored. A leading `*.` includes the named host and every subdomain.
- For example, ignore `*.example.com`, then allow `work.example.com` to keep visits to that host. Choose **Include subdomains** on the allow rule to also keep visits to its children. The longest matching hostname wins. Exact rules win ties.
- Each new or edited ignore rule prompts you to keep or clear matching history. Clearing also respects allow exceptions. Deletion is permanent. Removing a rule does not restore history.
- **Enabled** pauses or resumes automatic deletion globally. You can still clear history manually while paused.

## Screenshots

Select an image to view it at full size.

| Site rules | Exceptions in dark mode | History cleanup |
| --- | --- | --- |
| [![Settings that ignore example.com but allow work.example.com](screenshots/02-rules.png)](screenshots/02-rules.png) | [![Dark toolbar popup offering to allow work.example.com](screenshots/03-exceptions.png)](screenshots/03-exceptions.png) | [![Confirmation prompt offering to keep or clear earlier visits](screenshots/04-cleanup.png)](screenshots/04-cleanup.png) |

## Privacy and limitations

Firefox records a visit before the extension can delete it. It might appear briefly, reach disk or sync, or remain if the extension is disabled or interrupted. Keeping existing history only skips the bulk cleanup. When you revisit an ignored URL, Firefox removes **all** visits to that URL. Bookmarks, open tabs, recently closed tabs and other suggestion sources can still show the site.

The history permission lets the extension observe visits and remove entries. Tabs access supplies hostnames for the popup and per-tab badge. Local extension storage holds rules and settings only. There is no telemetry, remote service, browsing log or rule sync.

## Development

Start with [the maintenance and release guide](MAINTAINING.md) for the project layout, checks, dependency updates, versioning, GitHub releases and manual Mozilla submission.

### Reproduce the Mozilla submission

1. On Windows x64, install [Node.js 24.13.0](https://nodejs.org/dist/v24.13.0/node-v24.13.0-x64.msi) with npm and the PATH option enabled. Open a new Command Prompt. Check that `node -v` reports `v24.13.0` and `npm -v` reports `11.6.2`. If needed, install the matching npm with `npm install --global npm@11.6.2`.
2. Extract the source ZIP and open Command Prompt in the folder containing `package.json`.
3. Run `npm ci` to install the locked dependencies from npm. No credentials or API keys are required.
4. Run `npm run build`. This type-checks the source and runs `build.mjs` to bundle the extension with Vite and create both ZIP files.
5. Compare the files in `dist/` with the contents of the submitted extension ZIP. ZIP metadata such as timestamps can vary.

For optional checks, run `npm test` and `npm run lint`. Run `npm run smoke -- "path/to/browser.exe"` to test the build in a disposable browser profile using a local HTTP server. The test harness is added only to a temporary copy of the extension.

## Support and license

[Report an issue](https://github.com/zbecknell/IgnoreSiteHistory/issues) using example domains in place of personal browsing details. See the [privacy policy](PRIVACY.md) for how the extension handles data.

Released under the [MIT license](LICENSE).
