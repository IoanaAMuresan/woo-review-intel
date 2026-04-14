const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function getPreviousReport(reportsDir) {
  if (!fs.existsSync(reportsDir)) return null;
  
  const reports = fs.readdirSync(reportsDir)
    .filter(f => f.endsWith('-report.md'))
    .sort()
    .reverse();
  
  if (reports.length === 0) return null;
  
  const latestReport = reports[0];
  const content = fs.readFileSync(path.join(reportsDir, latestReport), 'utf8');
  
  return {
    filename: latestReport,
    date: latestReport.replace('-report.md', ''),
    content: content.substring(0, 3000) // first 3000 chars is enough for theme extraction
  };
}

async function runPipeline() {
  console.log('🚀 Starting Woo Review Intel Pipeline...\n');

  // Step 1: Fetch all sources
  console.log('📥 Step 1: Fetching reviews from all sources...');
  
  try {
    console.log('  → WordPress.org');
    execSync('node scripts/fetch-wordpress.js', { stdio: 'inherit' });
    
    console.log('  → Reddit');
    execSync('node scripts/fetch-reddit.js', { stdio: 'inherit' });

    console.log('  → G2');
    execSync('node scripts/fetch-g2.js', { stdio: 'inherit' });

    console.log('  → Capterra');
    execSync('node scripts/fetch-capterra.js', { stdio: 'inherit' });
    
  } catch (error) {
    console.error('Fetch error:', error.message);
  }

  // Step 2: Load all data
  console.log('\n📊 Step 2: Loading all review data...');
  
  const dataDir = path.join(__dirname, '..', 'data');
  const reportsDir = path.join(__dirname, '..', 'reports');
  const sources = {};
  
  const files = [
    'wordpress-reviews.json',
    'reddit-posts.json', 
    'g2-reviews.json',
    'capterra-reviews.json'
  ];
  
  for (const file of files) {
    const filePath = path.join(dataDir, file);
    if (fs.existsSync(filePath)) {
      sources[file.replace('.json', '')] = JSON.parse(
        fs.readFileSync(filePath, 'utf8')
      );
      console.log(`  ✓ Loaded ${file}`);
    } else {
      console.log(`  ✗ Missing ${file} - skipping`);
    }
  }

  // Step 3: Check for previous report
  console.log('\n🔍 Step 3: Checking for previous report...');
  const previousReport = getPreviousReport(reportsDir);
  
  if (previousReport) {
    console.log(`  ✓ Found previous report: ${previousReport.filename}`);
  } else {
    console.log('  ℹ No previous report found - this will be the baseline');
  }

  // Step 4: Send to Team Lead for synthesis
  console.log('\n🤖 Step 4: Sending to Team Lead for synthesis...');
  
  const previousContext = previousReport 
    ? `\n\nPREVIOUS REPORT (${previousReport.date}):\n${previousReport.content}\n\nIMPORTANT: Compare current findings against the previous report. For each theme:
- If it appeared in the previous report: summarize in ONE line and note "(recurring since ${previousReport.date})"
- If it is NEW since the previous report: mark with 🆕 and give full detail
- If it has ESCALATED (more mentions or more sources): mark with 🔺 and explain what changed
- If it has FADED (fewer mentions): mark with 🔻 and note it briefly`
    : '\n\nThis is the first report - no previous data to compare against. Treat all findings as baseline.';

  const prompt = `You are the Team Lead for WooCommerce review intelligence.

Here is review data collected from multiple public sources today:

${JSON.stringify(sources, null, 2)}
${previousContext}

Please analyze this data and produce a structured intelligence report following your instructions.`;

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
      system: fs.readFileSync(
        path.join(__dirname, '..', '.claude', 'agents', 'team-lead.md'),
        'utf8'
      ),
      messages: [{ role: 'user', content: prompt }]
    })
  });

  const data = await response.json();
  const teamLeadReport = data.content[0].text;
  
  console.log('\n✅ Team Lead report received');

  // Step 5: Get specialist perspectives
  console.log('\n👥 Step 5: Getting specialist perspectives...');
  
  const specialists = ['engineer', 'marketing', 'product-manager'];
  const specialistReports = {};

  for (const specialist of specialists) {
    console.log(`  → Consulting ${specialist}...`);
    
    const specResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-opus-4-5',
        max_tokens: 2000,
        system: fs.readFileSync(
          path.join(__dirname, '..', '.claude', 'agents', `${specialist}.md`),
          'utf8'
        ),
        messages: [{ 
          role: 'user', 
          content: `Here is the Team Lead's summary:\n\n${teamLeadReport}\n\nPlease provide your perspective.`
        }]
      })
    });

    const specData = await specResponse.json();
    specialistReports[specialist] = specData.content[0].text;
  }

  // Step 6: Write final report
  console.log('\n📝 Step 6: Writing final report...');
  
  const date = new Date().toISOString().split('T')[0];
  
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }

  const diffNote = previousReport 
    ? `> Compared against previous report: ${previousReport.filename}\n> 🆕 = New this week | 🔺 = Escalating | 🔻 = Fading | No emoji = Recurring\n`
    : `> This is the baseline report. Future reports will highlight changes.\n`;

  const finalReport = `# WooCommerce Review Intelligence Report
Date: ${date}

${diffNote}
---

## Team Lead Summary

${teamLeadReport}

---

## Engineer Perspective

${specialistReports['engineer']}

---

## Marketing Perspective

${specialistReports['marketing']}

---

## Product Manager Perspective

${specialistReports['product-manager']}
`;

  const reportPath = path.join(reportsDir, `${date}-report.md`);
  fs.writeFileSync(reportPath, finalReport);
  
  console.log(`\n🎉 Done! Report saved to reports/${date}-report.md`);
  
  if (previousReport) {
    console.log(`📊 Compared against: ${previousReport.filename}`);
  }
}

runPipeline().catch(console.error);