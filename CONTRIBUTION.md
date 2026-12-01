# Contributing to Kagent

Thank you for your interest in contributing to Kagent! This document provides guidelines and instructions for contributing to the project.

## Table of Contents
- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Pull Request Process](#pull-request-process)
- [Style Guide](#style-guide)
- [Documentation](#documentation)
- [Testing](#testing)
- [Contributing Blog Posts](#contributing-blog-posts)
- [Contributing Build Guides](#contributing-build-guides)
- [Community](#community)
- [License](#license)
- [Questions and Help](#questions-and-help)

## Code of Conduct

By participating in this project, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md). Please read it before contributing.

## Getting Started

1. Fork the repository
2. Clone your fork:
   ```bash
   git clone https://github.com/YOUR-USERNAME/website.git
   cd website
   ```
3. Add the upstream repository:
   ```bash
   git remote add upstream https://github.com/kagent-dev/website.git
   ```
4. Create a new branch for your feature:
   ```bash
   git checkout -b feature/your-feature-name
   ```
5. Install dependencies (web + docs npm packages and Hugo modules):
   ```bash
   make install
   ```
6. Start a development server:
   ```bash
   make serve-web    # Next.js marketing site  -> http://localhost:3000
   make serve-docs   # Hugo docs               -> http://localhost:1313/docs/
   make preview      # combined build via wrangler -> http://localhost:3000
   ```

See [DEVELOPMENT.md](DEVELOPMENT.md) for the full architecture (Next.js marketing
site + Hugo docs) and authoring conventions.

## Pull Request Process

1. Update your fork with the latest changes from upstream:
   ```bash
   git fetch upstream
   git rebase upstream/main
   ```

2. Push your changes to your fork:
   ```bash
   git push origin feature/your-feature-name
   ```

3. Create a Pull Request from your fork to the main repository

4. Fill out the PR template with all required information

5. Address review comments if requested by maintainers

6. Update your PR if needed:
   ```bash
   git add .
   git commit -m "address review comments"
   git push origin feature/your-feature-name
   ```

7. Once approved, a maintainer will merge your PR

## Contributing Blog Posts

The kagent website includes a blog section where we post about kagent. If you'd like to submit a blog post to [kagent.dev](https://kagent.dev), make sure your article meets the guidelines below. If you have any questions or you'd like to discuss your ideas, please send us a message on our [Discord server](https://bit.ly/kagentdiscord).

### Blog post guidelines

- Posts should be about the kagent project and valuable to our community
- Posts should focus on the open source kagent project and not vendor specific projects or products
- Any submitted blog posts must be original content and not a copy of existing blog posts

### Writing a new blog post on kagent

1. Create your blog post in `src/blogContent` folder. You can copy an existing blog post and modify it.
2. Make sure you add the following metadata at the top of your blog post - update the title, published date, description, author, and authorIds accordingly.

```json
export const metadata = {
  title: "AI Reliability Engineering For More Dependable Humans",
  publishDate: "2025-05-14T10:00:00Z",
  description: "AI Reliability Engineering (AIRE) brings AI agents to SRE and Platform Engineering workflows for dependable humans.",
  author: "Christian Posta",
  authorIds: ["christianposta"],
}
```
3. Next, you must add the blog post to the main blog page. You can do that by adding a new entry into the post array in this file `https://github.com/kagent-dev/website/blob/main/src/app/blog/page.tsx`. For example:

```json
const posts = [
    {
        slug: 'ai-reliability-aire',
        publishDate: '2025-05-14',
        title: 'AI Reliability Engineering For More Dependable Humans',
        description: 'AI Reliability Engineering (AIRE) brings AI agents to SRE and Platform Engineering workflows for dependable humans.',
    },
    ...
    {
        slug: 'your-blog-post-slug',
        publishDate: '2025-05-14',
        title: 'Your title',
        description: 'Your description',
    }
]
``` 
Make sure the slug in this file matches the slug you used in the .mdx file.

If you need to add a new author, you can do that in the [authors.ts file](https://github.com/kagent-dev/website/blob/main/src/app/blog/authors.ts). Make sure the id of an author matches the author ID you used in the metadata in your blog post.

4. All images can be added to the public/images folder. 

### Adding an existing blog post

To add an existing blog post, you can add a new entry into the `external-blog-posts.yaml` file. Same guidelines as above apply.

## Contributing Build Guides

Build guides are hands-on, step-by-step walkthroughs, published at [kagent.dev/build-guides](https://kagent.dev/build-guides). Each guide is one folder in `src/buildGuides`. Nothing else has to be edited: the index page, the guide's own page and the sitemap pick it up.

A guide's folder holds:

```
src/buildGuides/my-first-agent/
  guide.yaml        The guide's title, description and other details
  my-first-agent.md The guide
  attachments.md    Optional. Extra sections, shown after the guide on the same page
```

1. Name the folder after the guide. The name becomes the URL, so `my-first-agent` is served at `/build-guides/my-first-agent`. Use lowercase letters, numbers and hyphens.
2. Add a `guide.yaml`. Only `title` and `description` are required.

```yaml
title: Build your first agent
description: One or two sentences. Shown on the guide's card and under its title.
level: Beginner          # Beginner, Intermediate or Advanced
duration: 30 min         # free text
tags: [agents, mcp]
author: Your Name
updated: 2026-12-01      # YYYY-MM-DD
order: 1                 # lower numbers come first on the index page
verified: true           # true or false; true shows a "Verified" badge on the card and the guide
draft: true              # shown by `npm run dev` only, never published
```

3. Write the guide as one Markdown file in the folder. Use `##` for the main sections and `###` for the steps inside them; both appear in the "On this page" list. A `# Title` line at the top is optional and is not shown, because the page takes its title from `guide.yaml`.
4. If the guide has material that does not belong in the main flow, such as troubleshooting or an alternative path, put it in `attachments.md`. It is shown under an "Attachments" heading after the guide. A file with another name works too: set `attachments: <file>` in `guide.yaml`, and `guide: <file>` to say which file is the guide.
5. Put images in `public/images/build-guides/<guide-name>/` and link to them with an absolute path, such as `![The agent in the UI](/images/build-guides/my-first-agent/agent.png)`.
6. Run `make serve-web` and open http://localhost:3000/build-guides to check the result. The guide list is read when the server starts, so restart it after you add or rename a guide. Edits to a guide's text show up without a restart.

Things to know:

- Callouts use the GitHub alert syntax: a blockquote that starts with `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]` or `> [!CAUTION]` on its own line.
- A guide is plain Markdown. Raw HTML in it, such as an `<img>` tag or a placeholder like `<your-namespace>`, is not shown on the page; the build prints a warning with the line number. Use Markdown syntax, or put placeholders in backticks. The same goes for an image linked by a path relative to the guide: it will not load, and the build warns.
- A guide can be an `.mdx` file if it needs one of the site's components. MDX reads a bare `<` or `{` as the start of a component or an expression, and fails the build, so put such text in backticks.
- If `guide.yaml` is wrong or missing, `npm run dev` and the builds stop and name the folder and the field.
- A short guide can also be a single file, `src/buildGuides/<guide-name>.md`, with the fields of `guide.yaml` as YAML frontmatter on top.

## Style Guide

- Follow the existing code style
- Use meaningful variable and function names
- Write clear comments for complex logic
- Keep functions small and focused
- Use TypeScript for type safety
- Follow ESLint and Prettier configurations

## Documentation

The documentation is a [Hugo](https://gohugo.io/) site under `docs-site/`, built
with the Hextra theme and the shared `docs-theme-extras` overlay, and served under
the `/docs` path. To contribute:

- Edit the markdown directly under `docs-site/content/` — the directory tree maps
  to the URL and drives the sidebar. Preview with `make serve-docs`.
- Use GitHub-flavored alert blockquotes (`> [!NOTE]`, `> [!TIP]`, `> [!WARNING]`)
  for callouts; Hextra renders them as callouts and they also render on GitHub.
- Bump dependency versions in the single snippet file under
  `docs-site/assets/versions/` and reference them with the
  `{{</* reuse "versions/agent-substrate.md" */>}}` shortcode rather than
  hardcoding version numbers.
- Do not hand-edit the auto-generated reference pages (`kagent/resources/api-ref.md`,
  `kmcp/reference/api-ref.md`, `kagent/resources/helm.md`); they are regenerated
  nightly from the source repos.
- Update documentation for any changes to APIs, CLIs, or user-facing features, and
  add examples for new features.

See [DEVELOPMENT.md](DEVELOPMENT.md) for the full authoring conventions.

## Testing

- Write unit tests for new features
- Ensure all tests pass before submitting PR
- Include edge cases in tests
- Maintain or improve test coverage

## Commit Messages

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

- `feat:` A new feature
- `fix:` A bug fix
- `docs:` Documentation only changes
- `style:` Changes that do not affect the meaning of the code
- `refactor:` A code change that neither fixes a bug nor adds a feature
- `perf:` A code change that improves performance
- `test:` Adding missing tests or correcting existing tests
- `chore:` Changes to the build process or auxiliary tools

Example commit message:
```
feat(controller): add support for custom resource validation

This adds validation for the KagentApp custom resource to ensure
that the configuration is valid before applying it to the cluster.

Closes #123
```

## Signing Your Commits

All commits must be signed with a Developer Certificate of Origin (DCO). This is a lightweight way for contributors to certify that they wrote or otherwise have the right to submit the code they are contributing to the project.

### How to Sign Your Commits

1. Configure Git to sign your commits:
   ```bash
   git config --global user.signingkey YOUR_GPG_KEY_ID
   ```

2. Sign your commits when making them:
   ```bash
   git commit -s -m "your commit message"
   ```
   The `-s` flag adds a Signed-off-by line to your commit message.

3. For existing commits that need to be signed, you can amend them:
   ```bash
   git commit --amend -s --no-edit
   ```

4. When pushing changes, make sure to push the signed commits:
   ```bash
   git push --force-with-lease origin your-branch-name
   ```

### DCO Sign-off Format

Each commit message must include a sign-off line in the following format:
```
Signed-off-by: Your Name <your.email@example.com>
```

This line certifies that you have the right to submit the work under the project's license and agree to the Developer Certificate of Origin.

## Community

- Join our [Discord server](https://bit.ly/kagentdiscord) for discussions
- Participate in community calls (scheduled on our website)
- Help answer questions in GitHub issues
- Review pull requests from other contributors

## License

By contributing to this project, you agree that your contributions will be licensed under the project's license.

## Questions and Help

If you have any questions about contributing, please open an issue or reach out to the maintainers. 
