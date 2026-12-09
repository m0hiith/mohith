This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Private documents

Visit `/doc` for the PIN-protected document library. Set these server-side variables in
`.env.local` for development or in the deployment environment:

| Variable | Value |
| --- | --- |
| `DOC_PIN` | Four-digit PIN |
| `DOC_SESSION_SECRET` | 64 hex characters, generated with `openssl rand -hex 32` |
| `DOC_FILES_DIR` | Absolute path to the private directory containing the original PDF filenames |
| `DOC_REDIS_REST_URL` | Redis HTTPS REST endpoint with EVAL support, required in production |
| `DOC_REDIS_REST_TOKEN` | Bearer token for that endpoint, required in production |

Mount the PDF directory on the server outside the deployment and public asset
directories. Serve the site over HTTPS. Production unlocks require the shared
rate limiter, which permits five attempts per 15-minute window for the vault.
