const test = require( 'node:test' );
const assert = require( 'node:assert' );
const { suggestSlugs } = require( '../assets/suggest.js' );

const LONG = 'yo-is-back-to-remind-us-of-a-time-when-the-internet-was-fun';

test( 'shortens a long headline', () => {
	assert.deepStrictEqual( suggestSlugs( LONG ), [
		'yo-back-remind-internet-fun',
		'yo-back-remind-time-internet',
		'yo-back-remind',
	] );
} );

test( 'leaves short slugs alone', () => {
	assert.deepStrictEqual( suggestSlugs( 'yo-is-back' ), [] );
} );

test( 'respects the maximum length', () => {
	for ( const suggestion of suggestSlugs( LONG, { maxLength: 15 } ) ) {
		assert.ok( suggestion.length <= 15, suggestion );
	}
} );

test( 'keeps negations', () => {
	const [ first ] = suggestSlugs( 'why-you-should-never-ever-deploy-on-a-friday-afternoon' );
	assert.ok( first.includes( 'never' ), first );
} );

test( 'does not drop words in other languages', () => {
	const [ first ] = suggestSlugs( 'a-casa-de-papel-volta-com-uma-nova-temporada', { english: false } );
	assert.ok( first.startsWith( 'a-' ), first );
} );

test( 'cuts a single enormous word', () => {
	assert.deepStrictEqual( suggestSlugs( 'a'.repeat( 50 ) ), [ 'a'.repeat( 30 ) ] );
} );
