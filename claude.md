# Woo Review Intel

## Project Purpose
This project monitors public reviews of WooCommerce across four sources and produces 
actionable intelligence reports. It is run manually when a new report is needed.

## What This Project Does
1. Fetches reviews from WordPress.org, Reddit, G2, and Capterra
2. The Team Lead aggregates and clusters themes across all sources
3. Specialist advisors (Engineer, Marketing, PM) interpret findings from their angle
4. A final markdown report is saved to /reports ready to inform a P2 post

## Sources
- WordPress.org: https://wordpress.org/support/plugin/woocommerce/reviews/
- Reddit: r/woocommerce and r/Wordpress
- G2: https://www.g2.com/products/woocommerce/reviews
- Capterra: https://www.capterra.com/p/207345/WooCommerce/

## Output
Reports go in /reports as markdown files named YYYY-MM-DD-report.md

## How to Run
Tell Claude: "Run the review intel pipeline and produce today's report"

## Tone
This is internal intelligence work. Reports should be direct, specific, and actionable.
No fluff. Flag emerging patterns. Note when something appears across multiple sources.