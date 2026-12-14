<?php

$post_id = get_the_ID();
$cache_key = 'reviews_block_' . $post_id;

$data = get_transient($cache_key);

if (!$data) {

    $fields = get_fields();

    $data = [
        'title'    => $fields['reviews_main_title'] ?? '',
        'tap_text' => $fields['reviews_tap_text'] ?? '',
        'cta_text' => $fields['reviews_cta_text'] ?? '',
        'cta_url'  => $fields['reviews_cta_url'] ?? '',
        'items'    => []
    ];

    $items = $fields['reviews_items'] ?? [];

    if (!empty($items)) {

        foreach ($items as $item) {

            if (empty($item['image']['ID'])) continue;

            $data['items'][] = [
                'image_id' => $item['image']['ID'],
            ];
        }
    }

    set_transient($cache_key, $data, 12 * HOUR_IN_SECONDS);
}

$title    = $data['title'] ?? '';
$tap_text = $data['tap_text'] ?? '';
$cta_text = $data['cta_text'] ?? '';
$cta_url  = $data['cta_url'] ?? '';
$items    = $data['items'] ?? [];

if (empty($items)) {
    return;
}

// Prime attachment caches in one pass so each slide's wp_get_attachment_image()
// doesn't trigger its own post/meta queries (avoids N+1).
$image_ids = array_filter(wp_list_pluck($items, 'image_id'));
if ($image_ids) {
    _prime_post_caches($image_ids, false, true);
}

$block_anchor  = $block['anchor'] ?? '';
$block_classes = 'reviews' . (!empty($block['className']) ? ' ' . $block['className'] : '');

?>

<section class="<?= esc_attr($block_classes); ?>" <?= $block_anchor ? 'id="'.esc_attr($block_anchor).'"' : ''; ?>>

    <?php // Instagram icon defined once and referenced from each slide via <use>. ?>
    <svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
        <symbol id="reviews-ig-icon" viewBox="0 0 2500 2500">
            <radialGradient id="reviews-ig-a" cx="332.14" cy="2511.81" r="3263.54" gradientUnits="userSpaceOnUse"><stop offset=".09" stop-color="#fa8f21"/><stop offset=".78" stop-color="#d82d7e"/></radialGradient>
            <path fill="url(#reviews-ig-a)" d="M833.4 1250c0-230.11 186.49-416.7 416.6-416.7s416.7 186.59 416.7 416.7-186.59 416.7-416.7 416.7-416.6-186.59-416.6-416.7m-225.26 0c0 354.5 287.36 641.86 641.86 641.86s641.86-287.36 641.86-641.86S1604.5 608.14 1250 608.14 608.14 895.5 608.14 1250m1159.13-667.31a150 150 0 1 0 150.06-149.94h-.06a150.07 150.07 0 0 0-150 149.94M745 2267.47c-121.87-5.55-188.11-25.85-232.13-43-58.36-22.72-100-49.78-143.78-93.5s-70.88-85.32-93.5-143.68c-17.16-44-37.46-110.26-43-232.13-6.06-131.76-7.27-171.34-7.27-505.15s1.31-373.28 7.27-505.15c5.55-121.87 26-188 43-232.13 22.72-58.36 49.78-100 93.5-143.78s85.32-70.88 143.78-93.5c44-17.16 110.26-37.46 232.13-43 131.76-6.06 171.34-7.27 505-7.27s373.28 1.31 505.15 7.27c121.87 5.55 188 26 232.13 43 58.36 22.62 100 49.78 143.78 93.5s70.78 85.42 93.5 143.78c17.16 44 37.46 110.26 43 232.13 6.06 131.87 7.27 171.34 7.27 505.15s-1.21 373.28-7.27 505.15c-5.55 121.87-25.95 188.11-43 232.13-22.72 58.36-49.78 100-93.5 143.68s-85.42 70.78-143.78 93.5c-44 17.16-110.26 37.46-232.13 43-131.76 6.06-171.34 7.27-505.15 7.27s-373.28-1.21-505-7.27M734.65 7.57c-133.07 6.06-224 27.16-303.41 58.06C349 97.54 279.38 140.35 209.81 209.81S97.54 349 65.63 431.24c-30.9 79.46-52 170.34-58.06 303.41C1.41 867.93 0 910.54 0 1250s1.41 382.07 7.57 515.35c6.06 133.08 27.16 223.95 58.06 303.41 31.91 82.19 74.62 152 144.18 221.43S349 2402.37 431.24 2434.37c79.56 30.9 170.34 52 303.41 58.06C868 2498.49 910.54 2500 1250 2500s382.07-1.41 515.35-7.57c133.08-6.06 223.95-27.16 303.41-58.06 82.19-32 151.86-74.72 221.43-144.18s112.18-139.24 144.18-221.43c30.9-79.46 52.1-170.34 58.06-303.41 6.06-133.38 7.47-175.89 7.47-515.35s-1.41-382.07-7.47-515.35c-6.06-133.08-27.16-224-58.06-303.41-32-82.19-74.72-151.86-144.18-221.43S2150.95 97.54 2068.86 65.63c-79.56-30.9-170.44-52.1-303.41-58.06C1632.17 1.51 1589.56 0 1250.1 0S868 1.41 734.65 7.57"/>
        </symbol>
    </svg>

    <div class="container">
        <div class="stock__wrapper">

            <?php knot_eyebrow(get_field('reviews_eyebrow')); ?>

            <?php if ($title): ?>
                <h2><?= esc_html($title); ?></h2>
            <?php endif; ?>

            <div class="swiper reviews-slider">
                <div class="swiper-wrapper">

                    <?php foreach ($items as $item):

                        $image_id = $item['image_id'];

                        $img = wp_get_attachment_image(
                            $image_id,
                            'large',
                            false,
                            [
                                'alt' => get_the_title($image_id),
                                'loading'  => 'lazy',
                                'decoding' => 'async',
                                'class'    => 'reviews-img'
                            ]
                        );

                        if (!$img) continue;

                        ?>

                        <div class="swiper-slide">
                            <div class="reviews-card">

                                <?php // Cards are decorative (no per-card links) — the whole section
                                      // has a single Instagram CTA below, so there are no adjacent
                                      // redundant links. ?>
                                <div class="reviews__image-wrapper">

                                    <?= $img ?>

                                    <div class="svg-wrapper">
                                        <svg aria-hidden="true" focusable="false"><use href="#reviews-ig-icon"/></svg>
                                    </div>

                                </div>

                                <?php if ($tap_text): ?>
                                    <p class="reviews-card-hint-text"><?= esc_html($tap_text); ?></p>
                                <?php endif; ?>

                            </div>
                        </div>

                    <?php endforeach; ?>

                </div>
            </div>

            <?php if ($cta_url): ?>
                <div class="reviews__cta-wrap">
                    <a class="reviews-cta" href="<?= esc_url($cta_url); ?>" target="_blank" rel="noopener noreferrer">
                        <svg class="reviews-cta__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                            <rect x="2" y="2" width="20" height="20" rx="6" ry="6" fill="none" stroke="currentColor" stroke-width="2"/>
                            <circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2"/>
                            <circle cx="17.6" cy="6.4" r="1.5" fill="currentColor"/>
                        </svg>
                        <span><?= esc_html($cta_text ?: 'Дивитись у Instagram'); ?></span>
                    </a>
                </div>
            <?php endif; ?>

        </div>
    </div>
</section>
<?php /* knot-v2 */ ?>
