# 📦 Release Guide

Pushing a version tag starts `release.yml`. It runs `npm run release:check`, sends the package to npm's staging area with `npm stage publish`, and creates a **draft** GitHub Release. Nothing is public until you approve it on npm. The workflow signs in with npm Trusted Publishing, so it needs no npm token.

## 🚀 Quick Release Commands

| Version Type | Command                 | When to Use                       |
| ------------ | ----------------------- | --------------------------------- |
| **Patch**    | `npm run release:patch` | Bug fixes, minor improvements     |
| **Minor**    | `npm run release:minor` | New features, backward compatible |
| **Major**    | `npm run release:major` | Breaking changes                  |

## 🔄 Release Process

Before you start: your npm account has two-factor authentication (2FA) enabled, and you are on an up-to-date `master` with everything committed.

### 1. Set up the Trusted Publisher (first release with this flow only)

Do this on npmjs.com **right before step 2, not earlier**: the configuration expires if no publish succeeds within 2 days.

Go to the `css-gum` package → Settings → Trusted publishing, choose **GitHub Actions**, and fill in:

| Field                | Value                                                                           |
| -------------------- | ------------------------------------------------------------------------------- |
| Organization or user | `jzovvo`                                                                        |
| Repository           | `css-gum`                                                                       |
| Workflow filename    | `release.yml`                                                                   |
| Environment name     | leave empty                                                                     |
| Allowed actions      | staged publishing only: leave `npm publish` and `npm dist-tag` **not** selected |

npm does not check these values when you save them. A mistake only shows up in step 3. npm's documentation does not say whether staging alone counts as a successful publish, so finish step 4 within the 2 days too.

If the 2 days run out, delete the expired configuration and create it again.

### 2. Push the version tag

Run one of the commands above, whenever you want to release. It runs `npm run release:check`, bumps the version, commits, tags `vX.Y.Z`, and pushes `master` together with **all** your local tags.

✅ A `Release` run for `vX.Y.Z` appears under [GitHub Actions](https://github.com/jzovvo/css-gum/actions).

### 3. Wait for the workflow

✅ All of these are true:

- The run is green.
- The **Staged Packages** tab in your npmjs.com account settings lists `css-gum` `X.Y.Z`.
- The [releases page](https://github.com/jzovvo/css-gum/releases) has a draft named `Release vX.Y.Z`.

`npm view css-gum version` still prints the previous version.

### 4. Approve on npm

Decide whether this version should be public. If not, see [Not Publishing a Staged Version](#-not-publishing-a-staged-version).

On npmjs.com, open **Staged Packages**, review the version and its files, click **Approve**, and complete 2FA.

Or in a terminal (npm 11.15.0 or later, after `npm login`):

```bash
npm stage list css-gum          # shows the stage id
npm stage download <stage-id>   # optional: inspect the tarball
npm stage approve <stage-id>    # asks for 2FA
```

✅ `npm view css-gum version` prints `X.Y.Z`.

### 5. Publish the GitHub Release

Only after step 4 succeeded, so that the release never announces a version people cannot install. On the [releases page](https://github.com/jzovvo/css-gum/releases), edit the draft, check the notes, and click **Publish release**.

✅ The release is no longer marked `Draft`.

### 6. Delete the old token (after the first successful release only)

In the GitHub repository, go to Settings → Secrets and variables → Actions and delete `NPM_TOKEN`.

✅ `NPM_TOKEN` is no longer listed.

### 7. Point the examples at npm (after v2.0.0 is published only)

The three folders in `examples/` install css-gum from this repository (`file:../..`), because v2 was not on npm when they were written. Once it is:

1. In each `package.json`, change `"css-gum": "file:../.."` to `"css-gum": "^2.0.0"`, then run `npm install` in that folder.
2. Delete the `turbopack` setting in `examples/nextjs/next.config.ts`.
3. In each example's `README.md` and `README.zh-TW.md`, remove the step that builds the repository first.

✅ Each example installs and builds in a copy of its folder outside the repository.

## 🛑 Not Publishing a Staged Version

1. Reject it on npm: **Staged Packages** → **Reject**, or `npm stage reject <stage-id>`. Both ask for 2FA.
2. Delete the draft on the [releases page](https://github.com/jzovvo/css-gum/releases).
3. Delete the tag, both on GitHub and locally. A tag left locally would be pushed again by the next release command.

   ```bash
   git push origin --delete vX.Y.Z
   git tag -d vX.Y.Z
   ```

✅ The version is gone from **Staged Packages**, and the draft and the tag are gone from GitHub.

**Releasing again:** `package.json` on `master` still says `X.Y.Z`, so the release commands move on to the next number. After a rejected `2.0.0`, `release:major` would give `3.0.0`; use `release:patch` to get `2.0.1`.

Whether npm accepts `X.Y.Z` a second time is not clearly documented. The [`npm stage` reference](https://docs.npmjs.com/cli/v11/commands/npm-stage) mentions rejecting and staging the same version again to change its tag, but this has not been tried here. To try it, commit your fix and tag by hand:

```bash
git tag vX.Y.Z
git push origin master vX.Y.Z
```

## 🔧 When the Workflow Fails

Nothing becomes public. Open the failed step in the run's log.

- **Checks or build failed:** nothing was sent to npm. Fix and commit on `master`, delete the tag as in item 3 above, then tag the same number again with the two commands just above.
- **`Stage on npm` cannot authenticate (`ENEEDAUTH`):** compare the Trusted Publisher fields with step 1 (they are case-sensitive; to change them, delete the configuration and create a new one), or recreate it if it expired. Then choose **Re-run failed jobs**.
- **`Draft GitHub Release` failed:** the version is already staged, so do not re-run the job. Create the draft yourself on the [releases page](https://github.com/jzovvo/css-gum/releases) (**Draft a new release** → choose the tag → **Save draft**), then continue with step 4.

## 📝 Version Guidelines

### Patch Releases (0.0.X)

- Bug fixes
- Documentation updates
- Performance improvements
- Internal refactoring

### Minor Releases (0.X.0)

- New features
- New APIs (backward compatible)
- Deprecations (with warnings)
- Major performance improvements

### Major Releases (X.0.0)

- Breaking API changes
- Removed deprecated features
- Major architectural changes
- Minimum Node.js version changes

## 🚨 When a Published Release Has a Problem

Deprecate the bad version, then release a fix:

```bash
npm deprecate css-gum@X.Y.Z "Issue found, use A.B.C instead"
```

## 📊 Release Monitoring

Monitor releases through:

- **npm downloads**: [npmjs.com/package/css-gum](https://www.npmjs.com/package/css-gum)
- **GitHub insights**: Repository → Insights → Traffic
- **Issues/feedback**: Monitor GitHub issues after releases

## 📚 Related Documentation

- [npm staged publishing](https://docs.npmjs.com/staged-publishing)
- [npm trusted publishing](https://docs.npmjs.com/trusted-publishers)
- [Semantic Versioning](https://semver.org/)
