# Deen Studio

Deen Studio is the private page for the site owners. It edits the live app settings and the Android release details. Normal visitors never see it.

- Address: `https://deen.obiz.workers.dev/admin/`
- Password: the `ADMIN_KEY` secret on the Cloudflare Worker.
- The page is not in the app navigation and search engines are told not to index it.
- The password is checked by the Worker. The browser tab keeps the unlock until you close the tab or press **Lock Studio**.

## What each section controls

| Section | What it changes |
| --- | --- |
| Announcement bar | A short line at the top of every page. You can turn it off, set the text, the link and the button label. |
| Update notification | Sends a notice to installed Android apps and the web app. Installed apps read the live config from `/api/config` on launch and resume, show a banner and send a device notification when allowed. |
| Design and layout | Color palettes, custom brand and accent colors, corner roundness, and the order or visibility of dashboard cards. The phone preview in the Studio changes as you edit. |
| Home page | The dashboard hero line and the featured lesson. |
| Modules | Turns a module on or off in the navigation and dashboard. The content files stay in the app. |
| Build and release Android app | Builds and signs a new APK on GitHub Actions, updates the download page and release notes, and deploys the site. No computer needed. |
| Android release details | Version, release date, APK size, minimum Android, APK link, SHA-256 and release notes. These values power the download page. |
| Publish and deploy | Saves the config to GitHub and starts the deploy workflow. |

## How publishing works

1. Edit a section.
2. Press **Save draft for this browser** to preview the change on this device.
3. Press **Publish and deploy**.
4. The Worker checks the password, commits `public/app-config.json` to GitHub and starts the deploy workflow.
5. The workflow builds the site and deploys the Worker and assets.
6. The live site shows the new settings after two to four minutes.

If the deploy does not start, the commit is still saved. The next push to `main` will deploy it.

## One time setup

These values are already set for this project. Use this list if you move the project or rotate a key.

Worker secrets:

```bash
npx wrangler secret put ADMIN_KEY
npx wrangler secret put GITHUB_TOKEN
npx wrangler secret put GITHUB_REPO
npx wrangler secret put GITHUB_BRANCH
npx wrangler secret put GITHUB_ACTIONS_WORKFLOW
```

GitHub Actions secrets:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

The GitHub token needs Contents read and write, and Actions read and write, for this repository.

## Troubleshooting

| Message | Cause | Fix |
| --- | --- | --- |
| The password is not correct | The typed password does not match `ADMIN_KEY`. | Type the current password. If it was rotated, use the new one. |
| Deen Studio is not switched on | `ADMIN_KEY` is missing on the Worker. | Run `npx wrangler secret put ADMIN_KEY`. |
| GitHub publishing is not connected | `GITHUB_TOKEN` or `GITHUB_REPO` is missing. | Add both Worker secrets. |
| GitHub could not save the config | The token cannot write to the repository. | Check the token permissions and the repository name. |
| The deploy workflow could not be started | The workflow name or token permission is wrong. | Check `GITHUB_ACTIONS_WORKFLOW` and the Actions permission. |
| The site still shows old settings | The deploy is still running or the browser cached the old config. | Wait for the workflow, then reload the page. |
| Installed app still shows old design | The app reads the live config on launch and resume. Very old APK builds read the bundled config only. | Install the latest APK once, then future design changes arrive from the live config. |

## Security notes

- Never commit the password or tokens to the repository.
- Keep the password in the local credentials file, not in the app.
- Press **Lock Studio** when you finish on a shared computer.
- Rotate `ADMIN_KEY` with `npx wrangler secret put ADMIN_KEY` if it is shared by mistake.
- The public API only accepts the password for verify, publish and deploy. All other Studio data stays in the page.

## Files

- `worker/index.js`: password check, GitHub commit and workflow dispatch.
- `public/app-config.json`: the live config that the app reads.
- `.github/workflows/deploy.yml`: build and deploy workflow.
- `.github/workflows/android-release.yml`: cloud APK build and release workflow.
- `scripts/set-version.mjs`: bumps the app version before a release build.
- `src/app/admin/page.tsx`: the Studio page.
