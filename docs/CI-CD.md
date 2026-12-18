# Video Director: CI/CD

![CI/CD flow for Video Director](ci-cd.svg)

> Snapshot: 2026-12-19. Inspected `main` at `59d5909fca60`. This page describes the observed process; it does not define new checks or deploy rules.

## What runs and where

### Change

- Edit the skill, templates and setup scripts.

### QA · documented manual flow

- Check templates and render both 16:9 and 9:16.
- No configured GitHub Actions workflow was found.

### Delivery · GitHub Release

- Release asset: video-director.skill, verified on v1.2.
- Install locally via the provided shell/PowerShell scripts or manual copy.

## Operational notes

See the repository README, `install.sh`, `install.ps1`, and [the Releases page](https://github.com/DotanVG/video-director-skill/releases). Do not equate the existence of an artifact with continuous deployment.

No automatic release or marketplace publication verified.

## Source of truth

- [`README.md`](https://github.com/DotanVG/video-director-skill/blob/main/README.md)
