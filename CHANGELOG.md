# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-02-04

### Added
- Initial release of @knowcore/agentbrain
- `AgentBrain` client class with `retrieve()` method
- `healthCheck()` for connection verification
- Full TypeScript support with type definitions
- Automatic retry logic with exponential backoff
- Custom `KnowcoreError` class with detailed error info
- Support for KC-scoped and multi-KC API keys
- Browser (UMD) and Node.js (ESM/CJS) builds
- Comprehensive test suite with Jest
- CI/CD pipeline with GitHub Actions
