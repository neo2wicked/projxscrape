# Instagram Scraper

A simple Instagram scraper that allows users to login, lookup accounts, and export followers/following lists to CSV/JSON files.

## 🚀 Features

- ✅ Browser-based Instagram login (no credentials stored)
- ✅ Account stats lookup (posts, followers, following count)
- ✅ Export followers/following lists to CSV/JSON
- ✅ Automatic duplicate removal
- ✅ Real file downloads
- ✅ Web interface with login button
- ✅ Minimum 100 followers export limit
- ✅ Works with both public and private accounts (after login)

## 📋 Prerequisites

- **Node.js** (v18 or higher)
- **Google Chrome** (for browser automation)
- **Instagram account** (for login)

## 🏃‍♂️ Quick Start

### Option 1: Web Interface (Recommended)

1. **Clone the repository:**
```bash
git clone <repository-url>
cd projxscrape
```

2. **Install dependencies:**
```bash
npm install
```

3. **Start the web server:**
```bash
npm run web
```

4. **Open in browser:**
   - Navigate to http://localhost:3333
   - You'll see the Instagram Scraper interface

### Option 2: CLI Interface
```bash
npm start
```

## 📱 How to Use

### Web Interface Steps:

1. **Start the server** (see Quick Start above)
2. **Click "Login with Instagram"**
   - A Chrome browser window will open automatically
   - Log in to Instagram normally with your credentials
   - Handle 2FA if prompted
   - The page will detect when you're logged in and show "✅ Logged In"

3. **Search for accounts:**
   - Enter any Instagram username in the search box
   - Click "Lookup Account" to see follower/following counts

4. **Export followers/following:**
   - Enter the username you want to scrape
   - Set the number of followers (minimum 100)
   - Choose export format (JSON or CSV)
   - Click "Get Followers" or "Get Following"
   - Wait for the scraping to complete (may take several minutes)

5. **Download results:**
   - Once complete, click the download button
   - Files are saved to the `data/` folder and auto-download

### Important Notes:
- ⚠️ **Minimum 100 followers/following** for export
- ⚠️ **Rate limiting**: Don't scrape too frequently to avoid Instagram limits
- ⚠️ **Large lists**: May take 10+ minutes for accounts with many followers
- ✅ **Works with private accounts** if you follow them

## 🛠️ Troubleshooting

### Common Issues:

**Chrome not opening:**
- Make sure Google Chrome is installed
- Check that Chrome is installed at `/Applications/Google Chrome.app/` (Mac) or standard location (Windows/Linux)
- Try restarting the server if login fails

**Login fails:**
- Make sure you complete the login process in the opened Chrome window
- Handle any 2FA prompts that appear
- Don't close the browser window until you see "✅ Logged In"

**Scraping fails:**
- Make sure you're logged in first
- Try with smaller follower counts initially
- Some accounts may be rate-limited or protected

**Port already in use:**
```bash
# Kill existing processes
lsof -ti:3333 | xargs kill -9
# Then restart
npm run web
```

## 🏗️ Project Structure

```
projxscrape/
├── src/
│   ├── index.js        # CLI interface
│   ├── server.js       # Web server + API endpoints
│   ├── auth.js         # Browser automation & login
│   ├── scraper.js      # Instagram data extraction
│   └── exporter.js     # CSV/JSON file export
├── public/
│   └── index.html      # Web interface with login
├── api/                # Vercel serverless functions
├── data/               # Exported CSV/JSON files
└── package.json        # Dependencies & scripts
```

## 🔧 Available Scripts

- `npm start` - Run CLI interface
- `npm run web` - Start web server on port 3333
- `npm run build` - Build placeholder (for deployment)

## 🔒 Security & Ethics

### Security Features:
- ✅ **No credentials stored** - Uses real browser login
- ✅ **Local execution** - All data stays on your machine
- ✅ **Authentic login** - Uses Instagram's official login flow
- ✅ **No API bypass** - Respects Instagram's interface

### Ethical Usage:
- ⚠️ **Use responsibly** - Respect Instagram's Terms of Service
- ⚠️ **Rate limiting** - Don't scrape too aggressively
- ⚠️ **Educational purposes** - Learn about web automation
- ⚠️ **Respect privacy** - Only scrape public data or accounts you follow
- ⚠️ **No spam** - Don't use for mass following/unfollowing

## 🚀 Deployment Options

### Local (Recommended):
```bash
npm run web
# Opens on http://localhost:3333
```

### Vercel (Limited):
The project includes Vercel serverless functions but they're limited to public accounts only. Local execution is recommended for full functionality.

## 🛠️ Tech Stack

- **Runtime**: Node.js (v18+)
- **Backend**: Express.js
- **Automation**: Puppeteer + Chrome
- **Frontend**: Vanilla HTML/CSS/JavaScript
- **Export**: CSV-Writer library
- **Deployment**: Vercel (optional)

## 💡 Tips for Best Results

1. **Start small** - Test with accounts having <1000 followers first
2. **Stable connection** - Ensure good internet during large scrapes
3. **Don't interrupt** - Let the scraping process complete fully
4. **Regular breaks** - Don't scrape continuously to avoid rate limits
5. **Backup login** - Keep your Instagram session active

## 📝 License

MIT License - Use responsibly and ethically.

---

**Disclaimer**: This tool is for educational purposes. Users are responsible for compliance with Instagram's Terms of Service and applicable laws.