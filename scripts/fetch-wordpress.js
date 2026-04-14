const fs = require('fs');
const path = require('path');

async function fetchWordpressReviews() {
  console.log('Fetching WordPress.org reviews...');

  try {
    const reviews = [];
    const pagesToFetch = 5;

    for (let page = 1; page <= pagesToFetch; page++) {
      console.log(`Fetching page ${page}...`);
      const url = `https://wordpress.org/support/plugin/woocommerce/reviews/page/${page}/?output_format=md`;
      const response = await fetch(url);
      const markdown = await response.text();
      reviews.push({ page, content: markdown });
    }

    const outputDir = path.join(__dirname, '..', 'data');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const output = {
      source: 'wordpress.org',
      fetched_at: new Date().toISOString(),
      pages_fetched: pagesToFetch,
      reviews
    };

    fs.writeFileSync(
      path.join(outputDir, 'wordpress-reviews.json'),
      JSON.stringify(output, null, 2)
    );

    console.log('Saved to /data/wordpress-reviews.json');

  } catch (error) {
    console.error('Error:', error.message);
  }
}

fetchWordpressReviews();