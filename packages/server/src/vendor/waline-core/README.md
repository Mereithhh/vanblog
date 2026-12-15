Comment-only subset of [Waline Core 0.1.0](https://github.com/walinejs/waline/tree/d3da43aaa843d6ba2765dd6f23b00e56675b20ef/packages/core), MIT per its package.json. Pinned from source pending npm publication.

Keep the comment handler, its runtime, helpers and types. Omit other handler registrations and implementations, OAuth redirect and PoW implementation. Relative imports omit .js for Nest/Jest. Split optionalReplyId's undefined check for TypeScript without strictNullChecks. VanBlog-specific behavior belongs in provider/comment, outside this directory.
