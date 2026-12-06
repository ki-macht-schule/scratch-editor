# scratch-editor: The Scratch Editor Monorepo

If you'd like to use Scratch, please visit the [Scratch website](https://scratch.mit.edu/). You can build your own
Scratch project by pressing "Create" on that website or by visiting <https://scratch.mit.edu/projects/editor/>.

This is a source code repository for the packages that make up the Scratch editor and a few additional support
packages. Use this if you'd like to learn about how the Scratch editor works or to contribute to its development.

## Kiwi production tags

Kiwi deploys this fork from a git tag. It does not deploy the `kiwi` branch, and it does not install a release from npm. `Release.md` is the upstream Publish workflow. That workflow publishes the Scratch Foundation package names. Do not run it on this fork.

Pin to an upstream release tag (`vX.Y.Z` on `scratchfoundation/scratch-editor`), not to upstream `develop`. `develop` can gain thousands of commits without a release when history is imported.

The release tags live in `scratchfoundation/scratch-editor`. This fork does not have them, and GitHub stores no second remote for it. `upstream` is only a name in your local clone: a fresh clone has `origin` and nothing else, so `git fetch` cannot see those tags until you add the remote there. Skip the `remote add` if `git remote -v` already lists `upstream`.

1. `git remote add upstream https://github.com/scratchfoundation/scratch-editor.git`
2. `git fetch upstream tag vX.Y.Z`
3. Stop unless `git rev-parse vX.Y.Z^{commit}` is the upstream tag you just fetched.
4. Rebase only the Kiwi commits onto that tag. While `kiwi` is still based on fork `develop`: `git rebase --onto vX.Y.Z <fork-develop-sha> kiwi`. Once `kiwi` already contains a release tag: `git rebase --onto vNEW vOLD kiwi`.
5. Stop unless `git merge-base --is-ancestor vX.Y.Z HEAD` succeeds and `git rev-list --count vX.Y.Z..HEAD` is only the Kiwi commits.
6. `git tag -a vX.Y.Z-kiwi.N -m "Kiwi production pin on upstream vX.Y.Z"`
7. `git push origin vX.Y.Z-kiwi.N`

Do not move a tag after it has been pushed. Another Kiwi-only fix on the same upstream release is the next `N`. The next upstream release starts again at `kiwi.1`.

Pushing the tag does not update `origin/kiwi`. Updating that branch after the rebase rewrites the Kiwi commits and needs `git push --force-with-lease origin kiwi`.

The tag Kiwi builds and the tag Kiwi runs must be the same string: `scratch-editor#<tag>` in `schule.kiwi/app_sources.sh` and `scratch-editor:<tag>` in `schule.kiwi/otc/scripts/docker-compose.py`. `build_git.sh` uses the part after `#` as the image tag.

## What's in this repository?

The `packages` directory in this repository contains:

- `scratch-gui` provides the buttons, menus, and other elements that you interact with when creating and editing a
  project. It's also the "glue" that brings most of the other modules together at runtime.
- `scratch-media-lib-scripts` builds (or rebuilds) media libraries for the editor.
- `scratch-paint` provides a way to draw vector (SVG) or bitmap (PNG) images for costumes and backdrops.
- `scratch-render` draws backdrops, sprites, and clones on the stage.
- `scratch-storage` helps load project assets like images and sounds. It also provides `ScratchFetch`, a customized
  wrapper around `fetch`.
- `scratch-svg-renderer` processes SVG (vector) images for use with Scratch projects.
- `scratch-vm` is the virtual machine that runs Scratch projects.
- `task-herder` manages queues of tasks with throttling and concurrency limits.

_Please add to this list as more packages are migrated to the monorepo._

Each package has its own `README.md` file with more information about that package.

## Monorepo migration

### What's going on?

We're migrating the Scratch editor packages into this monorepo. This will allow us to manage all the packages that
make up the Scratch editor in one place, making  it easier to manage dependencies and make changes that affect
multiple packages.

### Why are there only a few packages in this repo?

We're migrating packages in stages. The current plan, which is subject to change, has us migrating repositories in
four batches. We plan to complete the migration within 2025.

### What will happen to the existing repositories?

The existing repositories will be archived and made read-only. Those repositories contain valuable work and
information, including but not limited to issues and pull requests. We plan to keep that information available for
reference, and to selectively migrate it to this new repository.

## Thank you

Scratch would not be what it is today without help from the global community of Scratchers and open-source
contributors. Thank you for your contributions and support. _[Scratch on!](https://scratch.mit.edu/projects/65347738/fullscreen/)_

## Donate

We provide [Scratch](https://scratch.mit.edu) free of charge, and want to keep it that way! Please consider making a
[donation](https://www.scratchfoundation.org/donate) to support our continued engineering, design, community, and
resource development efforts. Donations of any size are appreciated. Thank you!
