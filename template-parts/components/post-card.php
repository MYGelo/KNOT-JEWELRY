<?php
$post_id = get_the_ID();
$price_meta = get_post_meta(get_the_ID(), 'price', true);
?>

<div class="all-posts__post-item" data-post-id="<?= esc_attr($post_id) ?>">

    <?php // Single link around image + title: avoids two adjacent redundant links
          // to the same URL. Image is decorative (alt=""), the title names the link. ?>
    <a href="<?= esc_url(get_permalink($post_id)) ?>" class="all-posts__post-link">

        <div class="all-posts__post-thumb image-wrapper">

            <?php if (has_post_thumbnail($post_id)) : ?>

                <?= get_the_post_thumbnail(
                    $post_id,
                    'medium',
                    [
                        'alt' => '',
                        'loading' => 'lazy'
                    ]
                ); ?>

            <?php endif; ?>

        </div>

        <div class="all-post__text-content">
            <h2 class="all-posts__item-title">
                <?php the_title(); ?>
            </h2>
        </div>

    </a>


    <div class="all-posts__price-wrapper">

        <div class="all-posts__categories">
            <?php

            foreach (['material','stone', 'category'] as $tax) {

                $terms = get_the_terms(get_the_ID(), $tax);

                if ($terms && !is_wp_error($terms)) {

                    foreach ($terms as $term) {

                        // Для category выводим только in-stock
                        if ($tax === 'category' && $term->slug !== 'in-stock') {
                            continue;
                        }

                        $class = 'all-posts__category';

                        if ($term->slug === 'in-stock') {
                            $class .= ' product-stock';
                        }

                        echo '<span class="' . esc_attr($class) . '">'
                            . esc_html($term->name)
                            . '</span>';
                    }
                }
            }
            ?>

        </div>

        <?php if ($price_meta): ?>

            <p class="all-posts__price">
                <?= esc_html($price_meta); ?>
                <span>грн</span>
            </p>

        <?php endif; ?>
    </div>

</div>
<?php /* knot-v2 */ ?>
