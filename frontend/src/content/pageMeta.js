import { GUIDES } from './guidesData.js';
import { SITE_NAME } from './site.js';

const PAGES = {
  '/': {
    title: 'India IFSC Status API — Retired Codes & Merger Lookup',
    description: 'Free, keyless REST API checking whether an Indian IFSC code is still listed in razorpay/ifsc releases and returning sourced merger replacements.',
  },
  '/docs': {
    title: 'API Docs — India IFSC Status API',
    description: 'Endpoint reference, response envelope, status definitions, and error codes for the India IFSC Status API.',
  },
  '/playground': {
    title: 'Playground — India IFSC Status API',
    description: 'Test IFSC status lookups, merger sheets, and metadata responses directly in your browser against the live API.',
  },
  '/guides': {
    title: 'Guides — India IFSC Status API',
    description: 'Practical guides on handling retired IFSC codes, bank merger replacement chains, and safe payout validation.',
  },
  '/status': {
    title: 'Status — India IFSC Status API',
    description: 'Current dataset release, compared release history, shard counts, and input file checksums.',
  },
  '/about': {
    title: 'About — India IFSC Status API',
    description: 'Why the India IFSC Status API exists, how releases and merger sheets are processed, who built it, and how to report issues.',
  },
  '/404': {
    title: `Page Not Found — ${SITE_NAME}`,
    description: 'The requested page does not exist on the India IFSC Status API portal.',
  },
};

export function metaForPath(pathname) {
  if (PAGES[pathname]) return PAGES[pathname];
  const match = pathname.match(/^\/guides\/([a-z0-9-]+)$/);
  if (match) {
    const guide = GUIDES.find((g) => g.id === match[1]);
    if (guide) {
      return {
        title: `${guide.title} — ${SITE_NAME}`,
        description: guide.summary,
        guide,
      };
    }
  }
  return PAGES['/404'];
}
