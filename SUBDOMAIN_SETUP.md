# Setting Up as Subdomain (inventory.tuqueroandco.com)

This guide covers deploying this inventory app as a subdomain of tuqueroandco.com.

## Overview

You have two main options:
1. **Separate Deployment** (Recommended) - Deploy this app independently on Vercel/Netlify
2. **Monorepo Integration** - Add this as a route in your main tuqueroandco.com Next.js app

This guide covers Option 1 (Separate Deployment), which is simpler and keeps the apps independent.

**Note for Wix Users**: If your domain is registered through Wix, see the Wix-specific DNS instructions in Step 2.2 below.

---

## Step 1: Deploy to Vercel

### 1.1 Push to GitHub (if not already)

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin your-repo-url
git push -u origin main
```

### 1.2 Import to Vercel

1. Go to [vercel.com](https://vercel.com) and sign in
2. Click **"Add New Project"**
3. Import your GitHub repository
4. Vercel will auto-detect Next.js

### 1.3 Configure Environment Variables

In Vercel project settings → **Environment Variables**, add:

**If using OAuth 2.0:**
```env
GOOGLE_SHEET_ID=your_sheet_id
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_REDIRECT_URI=https://inventory.tuqueroandco.com/api/auth/callback
GOOGLE_REFRESH_TOKEN=your_refresh_token
```

**If using Service Account:**
```env
GOOGLE_SHEET_ID=your_sheet_id
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour key here\n-----END PRIVATE KEY-----\n"
```

### 1.4 Deploy

- Click **"Deploy"**
- Wait for build to complete
- You'll get a Vercel URL like: `tuqueroassist.vercel.app`

---

## Step 2: Configure Custom Domain (Subdomain)

### 2.1 Add Domain in Vercel

1. Go to your Vercel project → **Settings** → **Domains**
2. Click **"Add Domain"**
3. Enter: `inventory.tuqueroandco.com`
4. Vercel will show you DNS records to add

### 2.2 Configure DNS

In your domain registrar (where tuqueroandco.com is managed):

#### For Wix Users (Domain Registered with Wix)

If your domain is registered through Wix, you have two options:

**Option 1: Use Wix DNS Management (Recommended)**

1. Log in to your [Wix account](https://www.wix.com/my-account/site-selector)
2. Go to **Settings** → **Domains** (or **Premium** → **Domains**)
3. Click on your domain (tuqueroandco.com)
4. Click **"Manage DNS"** or **"DNS Settings"**
5. Click **"Add Record"** or **"Add DNS Record"**
6. Select **CNAME** as the record type
7. Fill in:
   - **Name/Host**: `inventory` (just the subdomain part, not the full domain)
   - **Value/Target**: `cname.vercel-dns.com` (or the value Vercel shows you)
   - **TTL**: `3600` (or leave as default)
8. Click **Save**

**Note**: If Wix doesn't allow CNAME records for subdomains (some Wix plans have limitations), use Option 2 below.

**Option 2: Point Nameservers to Vercel (Advanced)**

If you need more DNS control, you can point your domain's nameservers to Vercel:

1. In Vercel, go to your project → **Settings** → **Domains**
2. Add your root domain (tuqueroandco.com) - not just the subdomain
3. Vercel will provide nameserver addresses
4. In Wix:
   - Go to **Settings** → **Domains**
   - Click on your domain
   - Find **"Nameservers"** or **"DNS Nameservers"**
   - Change from Wix nameservers to Vercel's nameservers
   - Save changes

**⚠️ Important**: Changing nameservers will move ALL DNS management to Vercel. Your Wix site may stop working unless you configure it properly. Only do this if you're comfortable managing DNS in Vercel.

**Option 3: Use External DNS Provider**

If Wix DNS management is too limited, you can:
1. Transfer DNS management to another provider (like Cloudflare, which is free)
2. Point your domain's nameservers to the new provider
3. Add the CNAME record there

#### For Other Domain Registrars

**Option A: CNAME Record (Recommended)**
```
Type: CNAME
Name: inventory
Value: cname.vercel-dns.com
TTL: 3600 (or Auto)
```

**Option B: A Record (if CNAME not supported)**
```
Type: A
Name: inventory
Value: [Vercel's IP address - shown in Vercel dashboard]
TTL: 3600
```

### 2.3 Wait for DNS Propagation

- DNS changes can take 5 minutes to 48 hours
- Usually takes 5-30 minutes
- Check status in Vercel dashboard

---

## Step 3: Update OAuth Redirect URI (If Using OAuth)

If you're using OAuth 2.0 for Google Sheets:

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Navigate to **APIs & Services** → **Credentials**
3. Click on your OAuth 2.0 Client ID
4. Under **Authorized redirect URIs**, add:
   ```
   https://inventory.tuqueroandco.com/api/auth/callback
   ```
5. Under **Authorized JavaScript origins**, add:
   ```
   https://inventory.tuqueroandco.com
   ```
6. Click **Save**

---

## Step 4: Update Environment Variables

After DNS is configured and domain is live:

1. Go to Vercel project → **Settings** → **Environment Variables**
2. Update `GOOGLE_REDIRECT_URI` to:
   ```
   https://inventory.tuqueroandco.com/api/auth/callback
   ```
3. Redeploy (or it will auto-deploy on next push)

---

## Step 5: Link from Main Site (Optional)

If you want to link from tuqueroandco.com to the inventory:

### In your main tuqueroandco.com site:

Add a link in your navigation or footer:
```tsx
<Link href="https://inventory.tuqueroandco.com">
  View Inventory
</Link>
```

Or if you want it to look seamless, you can use a relative link:
```tsx
<Link href="https://inventory.tuqueroandco.com">
  Available Now
</Link>
```

---

## Step 6: SSL Certificate

Vercel automatically provisions SSL certificates via Let's Encrypt. Once DNS is configured, SSL will be active within a few minutes.

---

## Troubleshooting

### DNS Not Resolving

1. Check DNS propagation: Use [whatsmydns.net](https://www.whatsmydns.net)
2. Verify CNAME/A record is correct
3. Check Vercel dashboard for domain status

### Wix-Specific Issues

**"CNAME record not available" or "Cannot add subdomain"**
- Some Wix plans have limitations on DNS management
- Solution: Consider upgrading your Wix plan, or use an external DNS provider (like Cloudflare - free)
- Alternative: Point your domain's nameservers to Vercel (see Option 2 in Step 2.2)

**"Subdomain not working after adding DNS record"**
- Wix DNS changes can take longer to propagate (up to 48 hours)
- Make sure you only entered `inventory` in the Name field, not `inventory.tuqueroandco.com`
- Verify the CNAME value matches exactly what Vercel provided (usually `cname.vercel-dns.com`)
- Check that your Wix site is still working - if not, you may have accidentally modified the wrong DNS record

**"Wix site stopped working after DNS changes"**
- If you changed nameservers, your Wix site needs to be reconfigured
- Contact Wix support or revert nameserver changes
- Consider using a subdomain-specific DNS provider instead

### OAuth Redirect Errors

1. Ensure redirect URI in Google Cloud Console matches exactly
2. Check environment variable `GOOGLE_REDIRECT_URI` is set correctly
3. Clear browser cache and try again

### CORS Issues (if sharing resources)

If you need to share data between main site and subdomain:
- Add CORS headers in `next.config.js`:
```js
const nextConfig = {
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: 'https://tuqueroandco.com' },
          { key: 'Access-Control-Allow-Methods', value: 'GET,POST,OPTIONS' },
        ],
      },
    ];
  },
};
```

### Images Not Loading

- Ensure image URLs are absolute (not relative)
- Check that Google Drive images are publicly accessible
- Verify image proxy API routes work on subdomain

---

## Alternative: Monorepo Approach

If you prefer to have both apps in one codebase:

1. Create a monorepo structure:
   ```
   tuqueroandco/
   ├── apps/
   │   ├── main/          # Your main site
   │   └── inventory/     # This inventory app
   └── package.json
   ```

2. Use Next.js rewrites or middleware to route `inventory.tuqueroandco.com` to the inventory app

3. Deploy as a single Vercel project with domain routing

This is more complex but keeps everything in one place.

---

## Security Considerations

1. **Environment Variables**: Never commit `.env.local` or expose API keys
2. **CORS**: Only allow specific origins if sharing resources
3. **Rate Limiting**: Consider adding rate limiting to API routes
4. **Authentication**: If you want to protect the inventory, add authentication middleware

---

## Next Steps

1. ✅ Deploy to Vercel
2. ✅ Configure custom domain
3. ✅ Update OAuth redirect URIs
4. ✅ Test the subdomain
5. ✅ Add link from main site (optional)
6. ✅ Monitor for any issues

Your inventory will be live at: **https://inventory.tuqueroandco.com**

