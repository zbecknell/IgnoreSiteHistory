# Ignore Site History

A local-only WebExtension for Zen and Firefox desktop (Firefox 140 or later). It removes matching HTTP and HTTPS visits from history. Cookies, local storage, bookmarks, open tabs and recently closed tabs are left alone.

![Toolbar popup offering to ignore news.example.com or all of example.com](screenshots/01-choose.png)

## Try it

Open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, then select `dist/manifest.json` or the built ZIP. Pin the extension from the extensions menu. Temporary installation ends on restart. The package is unsigned. For permanent installation on standard Firefox, use Mozilla's signing process.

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
