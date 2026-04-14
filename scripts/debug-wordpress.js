async function debugWordpress() {
    const response = await fetch(
      'https://wordpress.org/support/plugin/woocommerce/reviews/'
    );
    const html = await response.text();
    
    // Print first 3000 characters so we can see the structure
    console.log(html.substring(0, 3000));
  }
  
  debugWordpress();