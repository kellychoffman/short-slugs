/**
 * A warning icon beside the sidebar's Slug label, which opens a dialog with
 * shorter options. The pre-publish check shows the same options.
 */
( function ( wp ) {
	const { createElement: el, createPortal, useEffect, useState, Fragment } = wp.element;
	const { Button, Modal, TextControl } = wp.components;
	const { useSelect, useDispatch } = wp.data;
	const { PluginPrePublishPanel, store: editorStore } = wp.editor;
	const { __, sprintf } = wp.i18n;
	const { cleanForSlug, safeDecodeURIComponent } = wp.url;
	const { maxLength, english } = window.shortSlugsSettings;

	// Changing the URL of a live post breaks links to it, so leave those alone.
	const LIVE = [ 'publish', 'private' ];

	// Core has no slot beside the Slug label, so find it in the page. The row is
	// identified by its link button because the label text is translated.
	function useSlugLabel() {
		const [ label, setLabel ] = useState( null );

		useEffect( () => {
			const find = () => {
				const toggle = document.querySelector( '.editor-post-url__panel-toggle' );
				const row = toggle && toggle.closest( '.editor-post-panel__row' );
				setLabel( row ? row.querySelector( '.editor-post-panel__row-label' ) : null );
			};
			// The sidebar can be closed and reopened at any time.
			const observer = new window.MutationObserver( find );
			observer.observe( document.body, { childList: true, subtree: true } );
			find();
			return () => observer.disconnect();
		}, [] );

		return label;
	}

	const warningIcon = el(
		'svg',
		{ width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': true, focusable: false },
		el( 'circle', { cx: 8, cy: 8, r: 8, fill: '#f0b849' } ),
		el( 'path', { d: 'M7 3.5h2v6H7zM7 11h2v2H7z', fill: '#1e1e1e' } )
	);

	function ShortSlugs() {
		// What the slug field held before a new slug was applied here.
		const [ applied, setApplied ] = useState( null );
		const [ isOpen, setOpen ] = useState( false );
		const [ custom, setCustom ] = useState( '' );
		const { editPost } = useDispatch( editorStore );
		const label = useSlugLabel();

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

		if ( ! relevant ) {
			return null;
		}

		const suggestions = window.shortSlugs.suggestSlugs( slug, { maxLength, english } );
		const tooLong = suggestions.length > 0;
		const justApplied = applied && applied.to === ownSlug;

		const apply = ( next ) => {
			setApplied( { from: ownSlug, to: next } );
			setCustom( '' );
			editPost( { slug: next } );
		};

		const length = Array.from( slug ).length;
		const customSlug = cleanForSlug( custom );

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
				el( 'p', null, el( 'code', { style: { wordBreak: 'break-all' } }, slug ) ),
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
				),
				el(
					'form',
					{
						style: { marginTop: '16px' },
						onSubmit: ( event ) => {
							event.preventDefault();
							if ( customSlug ) {
								apply( customSlug );
							}
						},
					},
					el( TextControl, {
						label: __( 'Or write your own', 'short-slugs' ),
						value: custom,
						onChange: setCustom,
						__next40pxDefaultSize: true,
						__nextHasNoMarginBottom: true,
					} ),
					el(
						Button,
						{
							type: 'submit',
							variant: 'primary',
							disabled: ! customSlug,
							__next40pxDefaultSize: true,
							style: { marginTop: '8px' },
						},
						__( 'Use this slug', 'short-slugs' )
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
			tooLong &&
				label &&
				createPortal(
					el( Button, {
						icon: warningIcon,
						size: 'small',
						label: __( 'This slug is long', 'short-slugs' ),
						'aria-haspopup': 'dialog',
						style: { marginLeft: '4px', verticalAlign: 'middle' },
						onClick: () => setOpen( true ),
					} ),
					label
				),
			isOpen &&
				body &&
				el( Modal, { title, size: 'small', onRequestClose: () => setOpen( false ) }, body ),
			body && el( PluginPrePublishPanel, { title, initialOpen: true }, body )
		);
	}

	wp.plugins.registerPlugin( 'short-slugs', { render: ShortSlugs, icon: null } );
} )( window.wp );
