/**
 * A long slug in the post sidebar gets a ! icon before it. The warning is added
 * to WordPress's own slug popover, styled as a notice, and to the pre-publish
 * check.
 */
( function ( wp ) {
	const { createElement: el, createPortal, useEffect, useState, Fragment } = wp.element;
	const { useSelect } = wp.data;
	const { PluginPrePublishPanel, store: editorStore } = wp.editor;
	const { __, sprintf } = wp.i18n;
	const { safeDecodeURIComponent } = wp.url;
	const { maxLength } = window.shortSlugsSettings;

	// Changing the URL of a live post breaks links to it, so leave those alone.
	const LIVE = [ 'publish', 'private' ];

	// "caution" from @wordpress/icons (GPL-2.0-or-later). WordPress does not load
	// that package as a script plugins can use, so the SVG is copied here.
	const cautionIcon =
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.5">' +
		'<path stroke-linejoin="round" d="M12 8L12 13M12 14.5L12 16M4.75 12C4.75 7.99593 7.99594 4.75 12 4.75C16.0041 4.75 19.25 7.99594 19.25 12C19.25 16.0041 16.0041 19.25 12 19.25C7.99594 19.25 4.75 16.0041 4.75 12Z"/></svg>';

	// The icon is drawn with CSS because React replaces the button's contents when
	// the slug changes. It is a mask, so it takes the text color. The popover box takes the colors of WordPress's warning
	// notice, with fallbacks for versions without these design tokens.
	const iconUrl = `url('data:image/svg+xml,${ encodeURIComponent( cautionIcon ) }')`;
	const warningStyles = `
		.editor-post-panel__row button.components-button.editor-post-url__panel-toggle[data-short-slugs-long]::before {
			content: "";
			flex: none;
			align-self: flex-start;
			width: 24px;
			height: 24px;
			margin: -4px 0 -4px -4px;
			background-color: currentColor;
			-webkit-mask: ${ iconUrl } center / contain no-repeat;
			mask: ${ iconUrl } center / contain no-repeat;
		}
		.short-slugs .short-slugs-warning {
			background: var(--wpds-color-background-surface-warning-weak, #fef8ee);
			border: 1px solid var(--wpds-color-stroke-surface-warning, #f0b849);
			border-radius: 8px;
			color: var(--wpds-color-foreground-content-warning, #1e1e1e);
			margin: 8px 0 0;
			padding: 12px;
		}
		.editor-post-url > .short-slugs .short-slugs-warning {
			margin-top: 16px;
		}
	`;

	// Core has no slot inside the slug popover, so find it in the page, along with
	// the button that shows the slug.
	function useSlugElements() {
		const [ toggle, setToggle ] = useState( null );
		const [ popover, setPopover ] = useState( null );
		// Our own container, kept above the permalink while core's popover is open.
		const [ host ] = useState( () => {
			const node = document.createElement( 'div' );
			node.className = 'short-slugs';
			return node;
		} );

		useEffect( () => {
			const find = () => {
				setToggle( document.querySelector( '.editor-post-url__panel-toggle' ) );

				const form = document.querySelector( '.editor-post-url' );
				if ( form ) {
					// Older versions have the link without its wrapping paragraph.
					const permalink =
						form.querySelector( '.editor-post-url__permalink' ) ||
						form.querySelector( '.editor-post-url__link' );
					if ( ! permalink ) {
						if ( host.parentNode !== form ) {
							form.appendChild( host );
						}
					} else if ( host.nextSibling !== permalink ) {
						permalink.parentNode.insertBefore( host, permalink );
					}
				}
				setPopover( form ? host : null );
			};
			// The sidebar and popover can be closed and reopened at any time.
			const observer = new window.MutationObserver( find );
			observer.observe( document.body, { childList: true, subtree: true } );
			find();
			return () => observer.disconnect();
		}, [ host ] );

		return { toggle, popover };
	}

	function ShortSlugs() {
		const { toggle, popover } = useSlugElements();

		const { slug, relevant } = useSelect( ( select ) => {
			const editor = select( editorStore );
			return {
				slug: safeDecodeURIComponent( editor.getEditedPostSlug() || '' ).toString(),
				relevant:
					editor.isPermalinkEditable() &&
					!! editor.getEditedPostAttribute( 'title' ) &&
					! LIVE.includes( editor.getCurrentPostAttribute( 'status' ) ),
			};
		}, [] );

		const length = Array.from( slug ).length;
		const isLong = relevant && length > maxLength;

		// A data attribute, because React rewrites the button's class names.
		useEffect( () => {
			if ( ! toggle || ! isLong ) {
				return;
			}
			toggle.setAttribute( 'data-short-slugs-long', '' );
			return () => toggle.removeAttribute( 'data-short-slugs-long' );
		}, [ toggle, isLong ] );

		if ( ! isLong ) {
			return null;
		}

		const warning = sprintf(
			/* translators: 1: current slug length. 2: recommended maximum. */
			__( 'This slug is %1$d characters, which makes a long URL. Try %2$d or fewer.', 'short-slugs' ),
			length,
			maxLength
		);

		return el(
			Fragment,
			null,
			el( 'style', null, warningStyles ),
			popover && createPortal( el( 'p', { className: 'short-slugs-warning' }, warning ), popover ),
			el(
				PluginPrePublishPanel,
				{ title: __( 'Long slug', 'short-slugs' ), initialOpen: true },
				el( 'p', null, warning ),
				el( 'p', null, __( 'To change it, close this panel and edit the slug in the post settings.', 'short-slugs' ) )
			)
		);
	}

	wp.plugins.registerPlugin( 'short-slugs', { render: ShortSlugs, icon: null } );
} )( window.wp );
