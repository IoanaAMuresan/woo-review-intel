const fs = require('fs');
const path = require('path');

async function fetchG2Reviews() {
  console.log('Fetching G2 reviews via Claude...');

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-opus-4-5',
      max_tokens: 4000,
      tools: [
        {
          type: 'web_search_20250305',
          name: 'web_search'
        }
      ],
      messages: [{
        role: 'user',
        content: `Search for WooCommerce reviews on G2 at https://www.g2.com/products/woocommerce/reviews
        
        Do not reproduce full review text. Instead:
        1. Identify the top complaint themes with approximate mention counts
        2. Identify the top praise themes with approximate mention counts  
        3. Note any specific product areas mentioned (performance, support, pricing, integrations etc)
        4. Note the overall rating and total review count
        
        Return as JSON:
        {
          "overall_rating": 4.4,
          "total_reviews": 1248,
          "complaint_themes": [
            {"theme": "...", "mentions": 20, "detail": "..."}
          ],
          "praise_themes": [
            {"theme": "...", "mentions": 30, "detail": "..."}
          ]
        }
        Return ONLY the JSON, no other text.`
      }]
    })
  });

  const data = await response.json();
  
  try {
    const textBlock = data.content.filter(b => b.type === 'text').pop();
    
    if (!textBlock) {
      console.error('No text response from Claude');
      return;
    }

    // Extract JSON from anywhere in the response
    const jsonMatch = textBlock.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error('No JSON found in response');
      console.log('Response was:', textBlock.text.substring(0, 200));
      return;
    }

    const reviews = JSON.parse(jsonMatch[0]);
    
    const output = {
      source: 'g2',
      fetched_at: new Date().toISOString(),
      total_reviews: reviews.total_reviews,
      overall_rating: reviews.overall_rating,
      complaint_themes: reviews.complaint_themes,
      praise_themes: reviews.praise_themes
    };

    const outputDir = path.join(__dirname, '..', 'data');
    fs.writeFileSync(
      path.join(outputDir, 'g2-reviews.json'),
      JSON.stringify(output, null, 2)
    );

    console.log(`Saved G2 data - ${reviews.total_reviews} reviews analyzed`);
    
  } catch (error) {
    console.error('Parse error:', error.message);
  }
}

fetchG2Reviews().catch(console.error);