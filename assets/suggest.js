/**
 * Turns a long slug into a few shorter candidates. No WordPress dependencies.
 */
( function ( root ) {
	// Negations ("not", "no", "never", "without") are left out on purpose:
	// dropping them would flip what the headline says.
	const FILLER = new Set(
		(
			'a an the and or but nor so yet of to in on at by for from with into onto about over under ' +
			'after before between through as than then is are am was were be been being has have had ' +
			'do does did will would can could should may might must it its this that these those there ' +
			'here i you he she we they me him her us them my your his our their who whom whose which ' +
			'what when where why how just very really actually now some any all also get gets got ' +
			'heres thats theres youre were theyre ive youve'
		).split( ' ' )
	);

	const length = ( words ) => Array.from( words.join( '-' ) ).length;

	// As many words as fit, in order from the start.
	function fromStart( words, max ) {
		const kept = [];
		for ( const word of words ) {
			if ( length( [ ...kept, word ] ) > max ) {
				break;
			}
			kept.push( word );
		}
		return kept;
	}

	// Alternates between the first and last words, so the subject and the
	// payoff of a headline both survive.
	function fromEnds( words, max ) {
		const head = [];
		const tail = [];
		let start = 0;
		let end = words.length - 1;
		while ( start <= end ) {
			const takeHead = head.length <= tail.length;
			const word = words[ takeHead ? start : end ];
			if ( length( [ ...head, word, ...tail ] ) > max ) {
				break;
			}
			if ( takeHead ) {
				head.push( word );
				start++;
			} else {
				tail.unshift( word );
				end--;
			}
		}
		return [ ...head, ...tail ];
	}

	/**
	 * @param {string}  slug             Hyphenated slug.
	 * @param {Object}  options
	 * @param {number}  options.maxLength Longest suggestion allowed.
	 * @param {boolean} options.english   Whether to drop English filler words.
	 * @return {string[]} Up to three suggestions, none longer than maxLength.
	 */
	function suggestSlugs( slug, { maxLength = 30, english = true } = {} ) {
		const words = String( slug ).split( '-' ).filter( Boolean );
		if ( length( words ) <= maxLength ) {
			return [];
		}

		let keywords = english ? words.filter( ( word ) => ! FILLER.has( word ) ) : words;
		if ( ! keywords.length ) {
			keywords = words;
		}

		const candidates = [
			fromEnds( keywords, maxLength ),
			fromStart( keywords, maxLength ),
			keywords.slice( 0, 3 ),
		]
			.filter( ( kept ) => kept.length && length( kept ) <= maxLength )
			.map( ( kept ) => kept.join( '-' ) );

		// A single enormous word: cut it, since there is no word break to use.
		if ( ! candidates.length ) {
			candidates.push( Array.from( keywords[ 0 ] ).slice( 0, maxLength ).join( '' ) );
		}

		return [ ...new Set( candidates ) ];
	}

	if ( typeof module !== 'undefined' && module.exports ) {
		module.exports = { suggestSlugs };
	} else {
		root.shortSlugs = { suggestSlugs };
	}
} )( this );
