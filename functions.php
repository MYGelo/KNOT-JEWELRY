<?php

require_once __DIR__ . '/inc/theme.php';

// Helpers first: maintenance-page.php calls get_field() while it loads, which
// boots ACF and fires acf/init right there — any field group registered on that
// hook must already have the functions it builds its choices from.
require_once __DIR__ . '/inc/helpers/order-form.php';

// Leads module: stores form submissions in WP. Remove this line (or set
// KNOT_LEADS_ENABLED=false in wp-config.php) to switch it off.
require_once __DIR__ . '/inc/leads/leads.php';

// Holidays module: seasonal site decoration, toggled from the Свята admin page.
// Remove this line (or set KNOT_HOLIDAYS_ENABLED=false in wp-config.php) to switch off.
require_once __DIR__ . '/inc/holidays/holidays.php';

require_once __DIR__ . '/inc/helpers/stock.php';

require_once __DIR__ . '/inc/helpers/header.php';

require_once __DIR__ . '/inc/acf/acf.php';

require_once __DIR__ . '/inc/enqueue-scripts.php';

require_once __DIR__ . '/inc/maintenance-page.php';

require_once __DIR__ . '/inc/helpers/hardening.php';

require_once __DIR__ . '/inc/helpers/translit.php';

require_once __DIR__ . '/inc/helpers/product.php';

require_once __DIR__ . '/inc/admin/items-table.php';

require_once __DIR__ . '/inc/all-posts.php';

require_once __DIR__ . '/inc/add-tax.php';

require_once __DIR__ . '/inc/helpers/comments.php';

require_once __DIR__ . '/inc/helpers/seo.php';

require_once __DIR__ . '/inc/helpers/eyebrow.php';

require_once __DIR__ . '/inc/helpers/cash.php';
/* knot-v2 */

<?php /* knot-v2 */ ?>
