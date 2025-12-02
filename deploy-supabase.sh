#!/bin/bash

# Supabase Deployment Script
# This script deploys Edge Functions and database migrations to Supabase

set -e

echo "🚀 Starting Supabase Deployment..."

# Check if Supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    echo "❌ Supabase CLI is not installed. Please install it first:"
    echo "   brew install supabase/tap/supabase"
    exit 1
fi

# Check if logged in
if [ -z "$SUPABASE_ACCESS_TOKEN" ]; then
    echo "📝 Please login to Supabase first:"
    echo "   supabase login"
    echo ""
    echo "   Or set SUPABASE_ACCESS_TOKEN environment variable:"
    echo "   export SUPABASE_ACCESS_TOKEN=your_access_token"
    exit 1
fi

# Link to project (if not already linked)
echo "🔗 Linking to Supabase project..."
supabase link --project-ref dkxnnmoadoxipmqrgujk || echo "Project already linked"

# Deploy Edge Functions
echo ""
echo "📦 Deploying Edge Functions..."

echo "  → Deploying generate-quiz..."
supabase functions deploy generate-quiz

echo "  → Deploying generate-flashcards..."
supabase functions deploy generate-flashcards

echo "  → Deploying compare-stocks..."
supabase functions deploy compare-stocks

echo "  → Deploying adaptive-learning..."
supabase functions deploy adaptive-learning

# Push database migrations
echo ""
echo "🗄️  Pushing database migrations..."
supabase db push

echo ""
echo "✅ Deployment complete!"
echo ""
echo "📋 Next steps:"
echo "   1. Set GEMINI_API_KEY secret in Supabase Dashboard:"
echo "      Project Settings → Edge Functions → Secrets"
echo "   2. Test the functions in your app"

