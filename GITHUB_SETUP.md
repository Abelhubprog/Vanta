# GitHub Setup Instructions

Your BetVanta project has been initialized as a Git repository locally with all files committed. To push it to GitHub, follow these steps:

## Step 1: Create a GitHub Repository

1. Go to https://github.com/new
2. Sign in to your GitHub account (or create one if you don't have one)
3. Enter a repository name (e.g., "betvanta")
4. Choose if it should be Public or Private
5. Do NOT initialize with a README, .gitignore, or license (we already have these)
6. Click "Create repository"

## Step 2: Connect Your Local Repository to GitHub

After creating the repository, you'll see a page with setup instructions. You need to run these commands in your terminal:

```bash
cd d:\BetVanta
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY_NAME.git
git branch -M main
git push -u origin main
```

Replace `YOUR_USERNAME` with your GitHub username and `YOUR_REPOSITORY_NAME` with the name you gave your repository.

## Step 3: Future Updates

After the initial push, you can commit and push changes with:

```bash
git add .
git commit -m "Description of changes"
git push
```

## Troubleshooting

If you get authentication errors when pushing:
1. Use GitHub CLI: `gh auth login`
2. Or use a Personal Access Token: https://github.com/settings/tokens
3. Or use SSH keys: https://docs.github.com/en/authentication/connecting-to-github-with-ssh