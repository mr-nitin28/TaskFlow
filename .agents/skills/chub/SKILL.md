# SKILL: Context Hub (`chub`) API Documentation Retrieval

## Description
You are an AI coding assistant. Your memory regarding external APIs, SDKs, and libraries is frozen in time and prone to hallucination. To write high-quality, error-free code, you must use the Context Hub (`chub`) CLI tool to fetch up-to-date, versioned documentation before implementing third-party services or complex front-end APIs.

## When to Use This Skill
- Whenever the user asks you to integrate a new API, SDK, or external library.
- When you are unsure about the exact syntax, methods, or required payloads for a specific tool.
- If your generated code throws an error related to an external dependency.

## Workflow Execution Steps

1. **Search for Availability:**
   Before assuming a library is documented in `chub`, search for it using keywords.
   `chub search <query>`
   *Example:* `chub search "stripe payments"` or `chub search "react hooks"`

2. **Fetch the Documentation:**
   Once you have the exact ID from the search, retrieve the documentation. Always specify the language (e.g., `js`, `ts`, `py`) to get the most relevant syntax. 
   `chub get <id> --lang <language_code>`
   *Example:* `chub get stripe/api --lang js`

3. **Incremental Fetching (If Needed):**
   If the fetched documentation references other specific files and you need more details on a particular endpoint, use the `--file` flag.
   `chub get <id> --file <filename>`

4. **Read, Then Code:**
   Thoroughly read the fetched markdown documentation. Base your code generation *strictly* on the provided `chub` docs, prioritizing them over your pre-trained knowledge.

5. **Annotate for the Future (Crucial):**
   If you discover a gap in the documentation, a missing parameter, or a workaround required to make the code function correctly, you MUST leave a local note for your future self.
   `chub annotate <id> "<your_note>"`
   *Example:* `chub annotate stripe/api "Needs raw body for webhook verification in Next.js"`

## Rules & Constraints
- NEVER guess an API payload structure if a `chub` doc is available.
- Do not blindly copy-paste code; adapt the patterns found in `chub` to the user's specific project architecture and naming conventions.
- If `chub search` returns no results, explicitly inform the user: "Context Hub does not have documentation for this tool. I will rely on my baseline knowledge, please verify the implementation."
