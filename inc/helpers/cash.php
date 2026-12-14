<?php
/* =========================================================
| REVIEWS CACHE
========================================================= */

function clear_reviews_block_cache($post_id) {

    if (!$post_id) return;

    if (wp_is_post_autosave($post_id) || wp_is_post_revision($post_id)) {
        return;
    }

    delete_transient('reviews_block_' . $post_id);
}

/* безопасный ACF хук */
add_action('acf/save_post', function($post_id) {

    if (!is_numeric($post_id)) return;

    clear_reviews_block_cache((int)$post_id);

}, 20);

add_action('save_post', 'clear_reviews_block_cache');


/* =========================================================
| STOCK CACHE
========================================================= */

function clear_in_stock_cache($post_id = null) {

    if ($post_id && get_post_type($post_id) !== 'post') {
        return;
    }

    delete_transient('in_stock_posts');
}

/* save post */
add_action('save_post', 'clear_in_stock_cache');

/* taxonomy changes (ограничено post type) */
add_action('set_object_terms', function($object_id, $terms, $tt_ids, $taxonomy) {

    if (get_post_type($object_id) !== 'post') return;

    clear_in_stock_cache($object_id);

}, 10, 4);

/* meta updates (ограничено post type) */
add_action('updated_post_meta', function($meta_id, $object_id, $meta_key) {

    if (get_post_type($object_id) !== 'post') return;

    // Internal bookkeeping keys don't change what the front end shows.
    $ignored = ['_knot_preload_images', '_edit_lock', '_edit_last'];
    if (in_array($meta_key, $ignored, true)) return;

    clear_in_stock_cache($object_id);

}, 10, 3);


/* =========================================================
| COMMENTS BLOCK CACHE
========================================================= */

function clear_all_comments_block_cache() {
    delete_transient('all_comments_block');
}

/* new comment, approve/spam/trash, edit, delete */
add_action('wp_insert_comment', 'clear_all_comments_block_cache');
add_action('wp_set_comment_status', 'clear_all_comments_block_cache');
add_action('edit_comment', 'clear_all_comments_block_cache');
add_action('trashed_comment', 'clear_all_comments_block_cache');
add_action('deleted_comment', 'clear_all_comments_block_cache');


/* =========================================================
| DELETED / TRASHED CONTENT + MEDIA
|
| Everything above reacts to *saving*. Without the hooks below a product that
| was trashed or deleted — or an image that was removed from the library —
| would keep being served from a transient until it expired, which shows up
| as ghost cards and broken images on the front end.
========================================================= */

function clear_caches_for_gone_post($post_id) {

    $post_type = get_post_type($post_id);

    if ($post_type === 'attachment') {
        // A deleted image can be referenced by any of the image-bearing caches.
        delete_transient('in_stock_posts');
        delete_transient('all_comments_block');
        bump_filter_cache();
        return;
    }

    if ($post_type !== 'post' && $post_type !== 'page') {
        return;
    }

    delete_transient('in_stock_posts');
    delete_transient('all_comments_block');
    clear_reviews_block_cache($post_id);
    bump_filter_cache();
}

add_action('before_delete_post', 'clear_caches_for_gone_post');
add_action('trashed_post', 'clear_caches_for_gone_post');
add_action('untrashed_post', 'clear_caches_for_gone_post');

/* media library: deletion and replacement both invalidate stored image data */
add_action('delete_attachment', 'clear_caches_for_gone_post');
add_action('attachment_updated', 'clear_caches_for_gone_post');


/* =========================================================
| FILTER CACHE VERSION
========================================================= */

function bump_filter_cache() {

    static $done = false;

    if ($done) return;
    $done = true;

    update_option('filter_cache_version', time());
}

add_action('save_post_post', 'bump_filter_cache');
add_action('created_term', 'bump_filter_cache');
add_action('edited_term', 'bump_filter_cache');
add_action('delete_term', 'bump_filter_cache');

/* Keep the per-taxonomy term list (get_cached_terms) fresh — the filter
   whitelist reads it, so a re-slug/rename must invalidate it immediately. */
function clear_cached_terms($term_id, $tt_id = 0, $taxonomy = '') {
    if ($taxonomy) {
        delete_transient('terms_' . $taxonomy);
    }
}

add_action('created_term', 'clear_cached_terms', 10, 3);
add_action('edited_term', 'clear_cached_terms', 10, 3);
add_action('delete_term', 'clear_cached_terms', 10, 3);
<?php /* knot-v2 */ ?>
