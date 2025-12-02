# CometLens - Privacy-First AI Market Intelligence

## Project Overview

CometLens is an AI-powered market research assistant that helps professionals and students research, analyze, and organize market insights with privacy-first workflows.

## How can I edit this code?

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## Configuration & Setup

### Required API Keys

This project requires API keys to be configured in Supabase Edge Functions:

1. **Perplexity API Key (for Comet Search)**
   - Get your API key from [Perplexity AI](https://www.perplexity.ai/)
   - Set it in Supabase: Go to Project Settings > Edge Functions > Secrets
   - Add secret: `COMET_API_KEY` = `your-perplexity-api-key`

2. **Gemini API Key (for Market Analysis)**
   - Get your API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
   - Set it in Supabase: Go to Project Settings > Edge Functions > Secrets
   - Add secret: `GEMINI_API_KEY` = `your-gemini-api-key`

**Setting up Supabase Secrets:**

```bash
# Using Supabase CLI (recommended)
supabase secrets set COMET_API_KEY=your-perplexity-api-key
supabase secrets set GEMINI_API_KEY=your-gemini-api-key

# Or via Supabase Dashboard:
# 1. Go to your project dashboard
# 2. Navigate to Settings > Edge Functions > Secrets
# 3. Add the secrets listed above
```

### Troubleshooting

If you see a 500 error when making queries:
- Check that both API keys are configured in Supabase secrets
- Verify the API keys are valid and have sufficient credits/quota
- Check the Supabase function logs for detailed error messages

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS
- Supabase (Database & Edge Functions)
- Perplexity AI (Comet Search)
- Google Gemini (Market Analysis)

## How can I deploy this project?

You can deploy this project using various hosting platforms:

- **Vercel**: Connect your GitHub repository and deploy automatically
- **Netlify**: Connect your repository and configure build settings
- **Supabase**: Use Supabase hosting for full-stack deployment

For detailed deployment instructions, see [DEPLOYMENT.md](./DEPLOYMENT.md)
