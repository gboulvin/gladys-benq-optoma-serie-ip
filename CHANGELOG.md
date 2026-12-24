# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.2.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.2.0] - 2026-12-03

## [1.1.0] - 2026-12-03

### Added

- First version of the BenQ / Optoma (série/IP) integration: local control (TCP) of BenQ and Optoma projectors, with power, picture mute, input and lamp hours.
- Scene triggers (power changed, input changed, projector unreachable), scene actions (set power, select input, refresh status) and a dashboard widget.
- Connection test in the Configuration screen; documentation and manifest in English, French, German and Spanish.

### Changed

- The SDK `@gladysassistant/integration-sdk` was checked against the latest release (0.16.1): no upgrade needed.

### Removed

- The demonstration devices, weather driver and demo scenes/widget of the template.

[Unreleased]: https://github.com/gboulvin/gladys-benq-optoma-serie-ip/compare/v1.2.1...HEAD
[1.2.1]: https://github.com/gboulvin/gladys-benq-optoma-serie-ip/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/gboulvin/gladys-benq-optoma-serie-ip/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/gboulvin/gladys-benq-optoma-serie-ip/releases/tag/v1.1.0
