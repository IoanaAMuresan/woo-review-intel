const fs = require('fs');
const path = require('path');

const SUBREDDITS = ['woocommerce', 'Wordpress'];
const SEARCH_TERMS = ['woocommerce problem', 'woocommerce issue', 'woocommerce slow', 'woocommerce broken'];

async function fetchSubredditPosts(subreddit) {
  console.log(`Fetching r/${subreddit}...`);
  const url = `https://www.reddit.com/r/${subreddit}/search.json?q=woocommerce&sort=new&limit=25&restrict_sr=false`;
  
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'woo-review-intel/1.0'
    }
  });
  
  const data = await response.json();
  const posts = data?.data?.children || [];
  
  return posts.map(p => ({
    subreddit: p.data.subreddit,
    title: p.data.title,
    text: p.data.selftext,
    score: p.data.score,
    num_comments: p.data.num_comments,
    created: new Date(p.data.created_utc * 1000).toISOString(),
    url: `https://reddit.com${p.data.permalink}`
  }));
}

async function fetchRedditReviews() {
  console.log('Fetching Reddit posts...');
  
  try {
    const allPosts = [];
    
    for (const subreddit of SUBREDDITS) {
      const posts = await fetchSubredditPosts(subreddit);
      console.log(`  Found ${posts.length} posts in r/${subreddit}`);
      allPosts.push(...posts);
      
      // Be polite to Reddit's servers
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    const outputDir = path.join(__dirname, '..', 'data');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    
    const output = {
      source: 'reddit',
      fetched_at: new Date().toISOString(),
      total: allPosts.length,
      posts: allPosts
    };
    
    fs.writeFileSync(
      path.join(outputDir, 'reddit-posts.json'),
      JSON.stringify(output, null, 2)
    );
    
    console.log(`Saved ${allPosts.length} total posts to /data/reddit-posts.json`);
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}

fetchRedditReviews();