/**
 * A warning icon in front of the sidebar's slug, inside WordPress's own slug
 * button. Shorter options are added to the popover that button opens and to
 * the pre-publish check.
 */
( function ( wp ) {
	const { createElement: el, createPortal, useEffect, useState, Fragment } = wp.element;
	const { Button } = wp.components;
	const { useSelect, useDispatch } = wp.data;
	const { PluginPrePublishPanel, store: editorStore } = wp.editor;
	const { __, sprintf } = wp.i18n;
	const { safeDecodeURIComponent } = wp.url;
	const { maxLength, english } = window.shortSlugsSettings;

	// Changing the URL of a live post breaks links to it, so leave those alone.
	const LIVE = [ 'publish', 'private' ];

	// "caution" from @wordpress/icons (GPL-2.0-or-later). WordPress does not load
	// that package as a script plugins can use, so the SVG is copied here.
	const CAUTION =
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" style="fill:none" stroke="currentColor" stroke-width="1.5" aria-hidden="true" focusable="false"><path d="M12 8L12 13M12 14.5L12 16M4.75 12C4.75 7.99593 7.99594 4.75 12 4.75C16.0041 4.75 19.25 7.99594 19.25 12C19.25 16.0041 16.0041 19.25 12 19.25C7.99594 19.25 4.75 16.0041 4.75 12Z" stroke-linejoin="round"/></svg>';

	// Core has no slot in the slug row or its popover, so find both in the page.
	function useSlugElements() {
		const [ toggle, setToggle ] = useState( null );
		const [ popover, setPopover ] = useState( null );
		// Our own container, kept at the end of core's popover while it is open.
		const [ host ] = useState( () => {
			const node = document.createElement( 'div' );
			node.className = 'short-slugs';
			return node;
		} );

		useEffect( () => {
			const find = () => {
				setToggle( document.querySelector( '.editor-post-url__panel-toggle' ) );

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

		return { toggle, popover };
	}

	// Puts the icon in front of the slug, inside core's button, the way the
	// Status button shows an icon before "Draft". It is plain DOM rather than a
	// portal so that clicking it still reaches the button's own click handler.
	function useSlugIcon( toggle, show ) {
		useEffect( () => {
			if ( ! toggle || ! show ) {
				return;
			}
			const message = __( 'This slug is long', 'short-slugs' );
			const icon = document.createElement( 'span' );
			icon.className = 'short-slugs-icon';
			icon.title = message;
			icon.style.cssText = 'display:inline-flex;flex:none;align-self:flex-start;margin:-4px 4px -4px -4px;color:#f0b849';
			icon.innerHTML = CAUTION;

			// Core replaces the button's contents when the slug changes.
			const place = () => {
				if ( icon.parentNode !== toggle ) {
					toggle.prepend( icon );
				}
			};
			const observer = new window.MutationObserver( place );
			observer.observe( toggle, { childList: true } );
			place();
			toggle.setAttribute( 'aria-description', message );

			return () => {
				observer.disconnect();
				icon.remove();
				toggle.removeAttribute( 'aria-description' );
			};
		}, [ toggle, show ] );
	}

	function ShortSlugs() {
		// What the slug field held before a new slug was applied here.
		const [ applied, setApplied ] = useState( null );
		const { editPost } = useDispatch( editorStore );
		const { toggle, popover } = useSlugElements();

		const { slug, ownSlug, relevant } = useSelect( ( select ) => {
			const editor = select( editorStore );
			return {
				slug: safeDecodeURIComponent( editor.getEditedPostSlug() || '' ).toString(),
				ownSlug: editor.getEditedPostAttribute( 'slug' ) || '',
				relevant:
					editor.isPermalinkEditable() &&
					!! editor.getEditedPostAttribute( 'title' ) &&
					! LIVE.includes( editor.getCurrentPostAttribute( 'status' ) ),
			};
		}, [] );

		const suggestions = relevant ? window.shortSlugs.suggestSlugs( slug, { maxLength, english } ) : [];
		const tooLong = suggestions.length > 0;
		useSlugIcon( toggle, tooLong );

		if ( ! relevant ) {
			return null;
		}

		const justApplied = applied && applied.to === ownSlug;

		const apply = ( next ) => {
			setApplied( { from: ownSlug, to: next } );
			editPost( { slug: next } );
		};

		const length = Array.from( slug ).length;

		let body = null;
		if ( tooLong ) {
			body = el(
				Fragment,
				null,
				el(
					'p',
					null,
					sprintf(
						/* translators: 1: current slug length. 2: recommended maximum. */
						__( 'This slug is %1$d characters, which makes a long URL. Try %2$d or fewer.', 'short-slugs' ),
						length,
						maxLength
					)
				),
				el( 'p', null, el( 'strong', null, __( 'Pick a shorter one:', 'short-slugs' ) ) ),
				el(
					'div',
					{ style: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '8px' } },
					suggestions.map( ( suggestion ) =>
						el(
							Button,
							{
								key: suggestion,
								variant: 'secondary',
								__next40pxDefaultSize: true,
								style: { height: 'auto', minHeight: '40px', textAlign: 'left', wordBreak: 'break-word' },
								onClick: () => apply( suggestion ),
							},
							suggestion
						)
					)
				)
			);
		} else if ( justApplied ) {
			body = el(
				Fragment,
				null,
				el( 'p', null, __( 'Slug shortened to:', 'short-slugs' ), ' ', el( 'code', null, slug ) ),
				el(
					Button,
					{
						variant: 'link',
						onClick: () => {
							editPost( { slug: applied.from } );
							setApplied( null );
						},
					},
					__( 'Undo', 'short-slugs' )
				)
			);
		}

		const title = __( 'Shorter slug', 'short-slugs' );

		return el(
			Fragment,
			null,
			popover && body && createPortal( el( 'div', { style: { marginTop: '16px' } }, body ), popover ),
			body && el( PluginPrePublishPanel, { title, initialOpen: true }, body )
		);
	}

	wp.plugins.registerPlugin( 'short-slugs', { render: ShortSlugs, icon: null } );
} )( window.wp );
