<?php
/**
 * Plugin Name:       Short Slugs
 * Plugin URI:        https://github.com/kellychoffman/short-slugs
 * Description:       Warns you in the block editor when your headline would make a very long URL slug.
 * Version:           0.6.0
 * Requires at least: 6.6
 * Requires PHP:      7.4
 * Author:            Kelly Hoffman
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       short-slugs
 */

defined( 'ABSPATH' ) || exit;

/**
 * Load the long-slug warning in the block editor.
 */
function short_slugs_enqueue_editor_assets() {
	$url = plugin_dir_url( __FILE__ ) . 'assets/';

	wp_enqueue_script(
		'short-slugs-editor',
		$url . 'editor.js',
		array( 'wp-components', 'wp-data', 'wp-editor', 'wp-element', 'wp-i18n', 'wp-plugins', 'wp-url' ),
		'0.6.0',
		true
	);

	/**
	 * Filters the slug length, in characters, above which a warning is shown.
	 *
	 * @param int $max_length Default 30.
	 */
	$max_length = (int) apply_filters( 'short_slugs_max_length', 30 );

	wp_add_inline_script(
		'short-slugs-editor',
		'window.shortSlugsSettings = ' . wp_json_encode(
			array(
				'maxLength' => max( 10, $max_length ),
			)
		) . ';',
		'before'
	);
}
add_action( 'enqueue_block_editor_assets', 'short_slugs_enqueue_editor_assets' );
