/**
 * Suggestions for the post sidebar and the pre-publish check.
 */
( function ( wp ) {
	const { createElement: el, useState, Fragment } = wp.element;
	const { Button } = wp.components;
	const { useSelect, useDispatch } = wp.data;
	const { PluginPostStatusInfo, PluginPrePublishPanel, store: editorStore } = wp.editor;
	const { __, sprintf } = wp.i18n;
	const { safeDecodeURIComponent } = wp.url;
	const { maxLength, english } = window.shortSlugsSettings;

	// Changing the URL of a live post breaks links to it, so leave those alone.
	const LIVE = [ 'publish', 'private' ];

	function ShortSlugs() {
		// What the slug field held before a suggestion was applied.
		const [ applied, setApplied ] = useState( null );
		const { editPost } = useDispatch( editorStore );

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
		const justApplied = applied && applied.to === ownSlug;

		if ( ! suggestions.length && ! justApplied ) {
			return null;
		}

		const body = justApplied
			? el(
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
			  )
			: el(
					Fragment,
					null,
					el(
						'p',
						null,
						sprintf(
							/* translators: 1: current slug length. 2: recommended maximum. */
							__( 'This slug is %1$d characters. Try %2$d or fewer:', 'short-slugs' ),
							Array.from( slug ).length,
							maxLength
						)
					),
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
									onClick: () => {
										setApplied( { from: ownSlug, to: suggestion } );
										editPost( { slug: suggestion } );
									},
								},
								suggestion
							)
						)
					)
			  );

		const title = __( 'Shorter slug', 'short-slugs' );

		return el(
			Fragment,
			null,
			el( PluginPostStatusInfo, null, el( 'div', { style: { width: '100%' } }, body ) ),
			el( PluginPrePublishPanel, { title, initialOpen: true }, body )
		);
	}

	wp.plugins.registerPlugin( 'short-slugs', { render: ShortSlugs, icon: null } );
} )( window.wp );
