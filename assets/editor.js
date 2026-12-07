/**
 * A warning icon after the sidebar's Slug label, which opens WordPress's own
 * slug popover. The warning is added to that popover and to the pre-publish
 * check.
 */
( function ( wp ) {
	const { createElement: el, createPortal, useEffect, useState, Fragment } = wp.element;
	const { Button } = wp.components;
	const { useSelect } = wp.data;
	const { PluginPrePublishPanel, store: editorStore } = wp.editor;
	const { __, sprintf } = wp.i18n;
	const { safeDecodeURIComponent } = wp.url;
	const { maxLength } = window.shortSlugsSettings;

	// Changing the URL of a live post breaks links to it, so leave those alone.
	const LIVE = [ 'publish', 'private' ];

	// "caution" from @wordpress/icons (GPL-2.0-or-later). WordPress does not load
	// that package as a script plugins can use, so the SVG is copied here.
	const cautionIcon = el(
		'svg',
		{
			viewBox: '0 0 24 24',
			width: 24,
			height: 24,
			// Inline, because button styles would otherwise fill the circle.
			style: { fill: 'none', color: '#f0b849' },
			stroke: 'currentColor',
			strokeWidth: 1.5,
			'aria-hidden': true,
			focusable: false,
		},
		el( 'path', {
			d: 'M12 8L12 13M12 14.5L12 16M4.75 12C4.75 7.99593 7.99594 4.75 12 4.75C16.0041 4.75 19.25 7.99594 19.25 12C19.25 16.0041 16.0041 19.25 12 19.25C7.99594 19.25 4.75 16.0041 4.75 12Z',
			strokeLinejoin: 'round',
		} )
	);

	// Core has no slot beside the Slug label or inside the slug popover, so find
	// both in the page. The row is identified by its link button because the
	// label text is translated.
	function useSlugElements() {
		const [ row, setRow ] = useState( { label: null, toggle: null } );
		const [ popover, setPopover ] = useState( null );
		// Our own container, kept at the end of core's popover while it is open.
		const [ host ] = useState( () => {
			const node = document.createElement( 'div' );
			node.className = 'short-slugs';
			return node;
		} );

		useEffect( () => {
			const find = () => {
				const toggle = document.querySelector( '.editor-post-url__panel-toggle' );
				const wrapper = toggle && toggle.closest( '.editor-post-panel__row' );
				const label = wrapper ? wrapper.querySelector( '.editor-post-panel__row-label' ) : null;
				setRow( ( old ) => ( old.label === label && old.toggle === toggle ? old : { label, toggle } ) );

				const form = document.querySelector( '.editor-post-url' );
				if ( form && host.parentNode !== form ) {
					form.appendChild( host );
				}
				setPopover( form ? host : null );
			};
			// The sidebar and popover can be closed and reopened at any time.
			const observer = new window.MutationObserver( find );
			observer.observe( document.body, { childList: true, subtree: true } );
			find();
			return () => observer.disconnect();
		}, [ host ] );

		return { ...row, popover };
	}

	function ShortSlugs() {
		const { label, toggle, popover } = useSlugElements();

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

		if ( ! relevant || length <= maxLength ) {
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
			label &&
				createPortal(
					el( Button, {
						icon: cautionIcon,
						size: 'small',
						label: __( 'This slug is long', 'short-slugs' ),
						'aria-haspopup': 'dialog',
						style: { marginLeft: '4px', verticalAlign: 'middle' },
						onClick: () => toggle.click(),
					} ),
					label
				),
			popover && createPortal( el( 'p', { style: { marginTop: '16px' } }, warning ), popover ),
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
