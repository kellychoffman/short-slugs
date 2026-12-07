# Short Slugs

WordPress builds a post's URL from its whole headline, so you get things like:

```
/2026/12/04/yo-is-back-to-remind-us-of-a-time-when-the-internet-was-fun/
```

Short Slugs suggests something tidier while you're still drafting:

```
/2026/12/04/yo-back-remind-internet-fun/
```

[**Try it in WordPress Playground**](https://playground.wordpress.net/?blueprint-url=https://raw.githubusercontent.com/kellychoffman/short-slugs/main/blueprint.json)

## How it works

- When a draft's slug is longer than 30 characters, a yellow **!** appears beside the **Slug** label in the post sidebar. Click it to open WordPress's own slug popover, which now includes the warning and your options. The same options show in a **Shorter slug** panel in the pre-publish check.
- Pick one of up to three suggestions, or edit the slug field as usual.
- Nothing changes unless you click. Published and private posts are left alone, so existing links don't break.
- On English sites, filler words ("is", "to", "the") are dropped. Negations like "not" and "never" are kept. Other languages are only trimmed at word breaks.

Everything runs in the browser. No settings, no external services, no build step.

## Install

Download the ZIP from this repo (Code → Download ZIP), then upload it under **Plugins → Add New → Upload Plugin**. Requires WordPress 6.6 or later and a permalink structure that includes the post name.

## Change the length

```php
add_filter( 'short_slugs_max_length', function () {
	return 20;
} );
```

## Develop

```bash
node --test tests/*.test.js
```

## License

GPL-2.0-or-later
