# Short Slugs

WordPress builds a post's URL from its whole headline, so you get things like:

```
/2026/12/04/yo-is-back-to-remind-us-of-a-time-when-the-internet-was-fun/
```

Short Slugs warns you while you're still drafting, so you can trim it before anyone links to it.

[**Try it in WordPress Playground**](https://playground.wordpress.net/?blueprint-url=https://raw.githubusercontent.com/kellychoffman/short-slugs/main/blueprint.json)

## How it works

- When a draft's slug is longer than 30 characters, a yellow **!** appears beside the **Slug** label in the post sidebar. Click it to open WordPress's own slug popover, which now includes the warning. Edit the slug there as usual.
- The same warning shows in a **Long slug** panel in the pre-publish check.
- Published and private posts are left alone, so you aren't nudged into breaking existing links.

Everything runs in the browser. No settings, no external services, no build step.

## Install

Download the ZIP from this repo (Code → Download ZIP), then upload it under **Plugins → Add New → Upload Plugin**. Requires WordPress 6.6 or later and a permalink structure that includes the post name.

## Change the length

```php
add_filter( 'short_slugs_max_length', function () {
	return 20;
} );
```

## License

GPL-2.0-or-later
