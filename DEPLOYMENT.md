# Supabase Deployment Guide

This guide will help you deploy the StockSense.AI Edge Functions and database migrations to Supabase.

## Prerequisites

1. **Supabase CLI installed**
   ```bash
   brew install supabase/tap/supabase
   ```

2. **Supabase Access Token**
   - Get your access token from: https://supabase.com/dashboard/account/tokens
   - Or login using: `supabase login`

## Quick Deployment

### Option 1: Using the Deployment Script

```bash
# First, get your access token
export SUPABASE_ACCESS_TOKEN=your_access_token_here

# Run the deployment script
./deploy-supabase.sh
```

### Option 2: Manual Deployment

#### Step 1: Login to Supabase

```bash
supabase login
```

This will open a browser for authentication.

#### Step 2: Link to Your Project

```bash
supabase link --project-ref dkxnnmoadoxipmqrgujk
```

#### Step 3: Deploy Edge Functions

Deploy each function:

```bash
# Deploy quiz generation function
supabase functions deploy generate-quiz

# Deploy flashcard generation function
supabase functions deploy generate-flashcards

# Deploy stock comparison function
supabase functions deploy compare-stocks
```

#### Step 4: Push Database Migrations

```bash
supabase db push
```

This will create the `learning_notes`, `quizzes`, and `flashcards` tables.

## Set Environment Variables

After deployment, make sure to set the required secrets in Supabase:

1. Go to: https://supabase.com/dashboard/project/dkxnnmoadoxipmqrgujk/settings/functions
2. Navigate to **Secrets** section
3. Add the following secrets:

   - **GEMINI_API_KEY**: Your Google Gemini API key
     - Get it from: https://makersuite.google.com/app/apikey
     - Required for: Quiz generation, Flashcard generation, Stock comparison

   - **PERPLEXITY_API_KEY**: (Already set if search is working)
     - Get it from: https://www.perplexity.ai/

## Verify Deployment

1. Check Edge Functions:
   - Go to: https://supabase.com/dashboard/project/dkxnnmoadoxipmqrgujk/functions
   - You should see: `generate-quiz`, `generate-flashcards`, `compare-stocks`

2. Check Database Tables:
   - Go to: https://supabase.com/dashboard/project/dkxnnmoadoxipmqrgujk/editor
   - You should see: `learning_notes`, `quizzes`, `flashcards`

## Troubleshooting

### CORS Errors
- Make sure all functions are deployed
- Check function logs in Supabase Dashboard

### Function Not Found (404)
- Verify the function name matches exactly
- Check that the function was deployed successfully

### API Key Errors
- Verify secrets are set correctly in Supabase Dashboard
- Check that API keys are valid and have credits/quota

### Database Migration Errors
- Check Supabase Dashboard → Database → Migrations
- Ensure you have proper permissions

## Testing Locally (Optional)

To test functions locally before deploying:

```bash
# Start Supabase locally
supabase start

# Test a function
supabase functions serve generate-quiz --env-file .env.local
```

---

**Need Help?** Check Supabase logs in the Dashboard for detailed error messages.

