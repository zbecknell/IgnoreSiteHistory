# Maintaining Ignore Site History

## Pick up the project

Check [CI](https://github.com/zbecknell/IgnoreSiteHistory/actions/workflows/ci.yml), [GitHub releases](https://github.com/zbecknell/IgnoreSiteHistory/releases) and [Mozilla Developer Hub](https://addons.mozilla.org/en-US/developers/addon/ignore-site-history/versions) separately. A GitHub release can exist while Mozilla review is pending.

Use Node.js 24.13.0, npm 11.6.2 and desktop Firefox. From the repository root run:

```sh
git status -sb
git remote -v
git var GIT_AUTHOR_IDENT
npm ci
npm run verify
```

Use your personal GitHub identity for this project. On a machine with multiple accounts, check which account the remote uses before pushing. Keep any SSH or identity overrides local to this checkout.

`verify` checks formatting, runs unit tests, type-checks and builds, lints the extension and launches Firefox in a temporary profile. If Firefox is outside its default location, run the individual commands in [package.json](package.json) and pass the executable to `npm run smoke -- "path/to/browser"`. The smoke test needs loopback networking. It checks real history deletion, cookie and local storage retention, toolbar status, cleanup and pause. Use a disposable profile for manual deletion tests too.

| Change | Files |
| --- | --- |
| Domain matching and exceptions | `src/rules.ts`, `tests/rules.test.ts` |
| Visit removal, cleanup and badges | `src/background.ts`, `tests/smoke.mjs` |
| Popup, options and local settings | `src/ui.ts`, `src/settings.ts`, `public/` |
| Permissions, extension identity and version | `public/manifest.json` |
| Packaging and source archive contents | `build.mjs` |
| Checks and publication | `.github/workflows/`, `.github/dependabot.yml` |

Keep the extension ID stable. If permissions or data handling change, revisit the manifest disclosure, privacy policy and Mozilla listing. When adding build inputs, include them in the source ZIP and verify a clean rebuild using the [README instructions](README.md#reproduce-the-mozilla-submission). If changing Node or npm, update CI, build instructions and the archive's BUILD.txt together.

## Routine changes

CI runs on pull requests and pushes to main. Review weekly Dependabot PRs for npm and GitHub Actions. Check release notes, lockfile changes and Firefox behavior before merging. Actions are pinned to commit hashes. No automatic merge is configured.

The Firefox Android 140 compatibility warning for the data collection declaration is expected for the desktop-only release. Keep Android unchecked on Mozilla until tested. Investigate new warnings.

## Release a new version

1. Start from an up-to-date main branch. Choose a new three-part version. For example, run `npm version 1.0.1 --no-git-tag-version` and set `version` in `public/manifest.json` to `1.0.1`. Check the changes to package.json, package-lock.json and the manifest.
2. Run `npm run verify`. Commit the version changes, get them onto main, and wait for green CI on the exact commit. Use descriptive PR titles for GitHub's generated release notes.
3. With a clean checkout, tag that commit. Replace the example version throughout.

```sh
git switch main
git pull --ff-only
git status -sb
git log -1 --oneline
git tag -a v1.0.1 -m "Ignore Site History 1.0.1"
git push origin refs/tags/v1.0.1
```

4. Check [Release](https://github.com/zbecknell/IgnoreSiteHistory/actions/workflows/release.yml). It validates the tag, runs CI on the tagged source, and transfers the tested ZIPs to a separate job. Only that job gets write access using GitHub's temporary token. Verify both assets appear on the release.
5. For a transient failure, rerun the failed job. For an existing tag without a release, choose **Run workflow** on main and enter the tag, including the v. This is how v1.0.0 was published. Check for a partial draft first. Never move a published tag or overwrite published assets. For a code fix, cut a new version.

## Submit to Mozilla manually

Download both named assets from the same GitHub release. In [Developer Hub](https://addons.mozilla.org/en-US/developers/addon/ignore-site-history/versions), upload a new version of the existing listed add-on.

1. Upload **IgnoreSiteHistory.zip** as the unsigned extension package. Check validation and select desktop Firefox.
2. Answer **Yes** to the source question. Upload **IgnoreSiteHistory-source.zip**. GitHub's automatic source archives are separate from this reviewer package.
3. Add user-facing changes and any reviewer instructions. Confirm the build steps match this version, submit and check the review status. Once approved, verify installation from Mozilla and check that existing settings survive an upgrade.

No Mozilla credentials belong in GitHub Actions. Keep account sign-in and submission in the browser.
