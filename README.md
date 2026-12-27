# Campaign Link Studio

[Русская инструкция](README.ru.md) · MIT · English and Russian

Tag up to 500 destinations for a newsletter, ad placement or social campaign in one pass. Review collisions before replacing tracking parameters. No install, server, analytics or API key.

![Campaign preview with three ready links, a conflict and a duplicate](preview.png)

## Run locally

1. Download the repository ZIP, unzip it and double-click **index.html**. Keep the JS and CSS files beside it. Switch languages with **EN / RU**.
2. Click **Load example**. Five addresses produce three ready links. Line 3 would change an existing source, and line 4 repeats the first destination.
3. Try **Replace conflicting tags on all links**. Line 3 joins the export and shows which tag changed. **Clear** resets all fields.
4. Paste one full public HTTP(S) URL per line. Enter source (e.g. newsletter), medium (email) and campaign (spring_launch). Use content to distinguish placements and term for a keyword.
5. Copy a single link, **Copy all** or download **CSV**. If clipboard access is blocked, copy the selected text manually. Confirm one link in your analytics setup before distribution.

For example, tagging the product link below keeps its size selector and jump target.

```text
https://example.com/shop?size=M#blue
https://example.com/shop?size=M&utm_source=news&utm_medium=email&utm_campaign=spring_launch&utm_content=hero#blue
```

## Rules and limits

- Blank optional fields leave existing values intact. Existing tags with a different value, mixed case or repeated keys require permission to replace. This applies only to the fields you fill in.
- Deduplication compares the generated URL strings exactly, including fragments. Browsers normalize hosts and paths. Different orders of unrelated query parameters may yield separate rows. The app does not visit pages, resolve redirects or verify analytics.
- Each value supports 120 UTF-16 code units. Each input and output URL supports up to 8,192 characters. Encode spaces in addresses as `%20`. Enter tag values as plain text.
- Use public URLs only. Checks for credentials and common signature parameters are partial. Never paste secrets or personal data. Tags can appear in logs and browser history.
- The UTF-8 CSV contains line number, original URL, generated URL and replaced field names. Only valid ready rows are exported. The app uses quoted fields and fixed safe prefixes. Import URL columns as text. No automatic storage of entries.

## Development

Run `node --test` with Node 22+ to check the dependency-free URL and CSV logic. To smoke-test the UI, follow the five-line example above and verify that CSV contains three data rows before replacement and four after.

Built by [API429](https://api429.com/en). For campaign teams preparing visuals, see the [image API guide](https://api429.com/en/image-api). The app works offline independently.
