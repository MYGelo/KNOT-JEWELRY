<?php
/**
 * Header behaviour chosen in Theme Settings → Settings Header.
 *
 * 'sticky' — always on screen (default, also while the option was never saved).
 * 'smart'  — hides on scroll down, returns on scroll up.
 */
function knot_header_behavior(): string {
	$value = function_exists('get_field') ? get_field('header_behavior', 'option') : '';

	return 'smart' === $value ? 'smart' : 'sticky';
}

<?php /* knot-v2 */ ?>
