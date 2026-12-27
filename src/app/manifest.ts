import type { MetadataRoute } from 'next';
import { FILE_HANDLER_ACCEPT, SHARE_FILE_ACCEPT, SHARE_FILES_FIELD } from '@/lib/share-target';
import { SITE, withBase } from '@/lib/site';

export const dynamic = 'force-static';

const ICON_SIZES = [48, 72, 96, 128, 144, 192, 256, 384, 512];

/**
 * Web app manifest, generated at build time so every URL (start_url, scope, icons,
 * screenshots, shortcuts) picks up the deployment sub-path (NEXT_PUBLIC_BASE_PATH):
 * on a GitHub Pages project site it becomes start_url "/toolbox/?source=pwa",
 * scope "/toolbox/", icons "/toolbox/icons/…". Next.js links this route
 * automatically from every page as /manifest.webmanifest.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: withBase('/?source=pwa'),
    name: 'Toolbox — Free Online Tools',
    short_name: 'Toolbox',
    description: 'Free privacy-first online tools. No upload. Works offline.',
    start_url: withBase('/?source=pwa'),
    scope: withBase('/'),
    display: 'standalone',
    display_override: ['window-controls-overlay', 'standalone', 'minimal-ui'],
    orientation: 'any',
    theme_color: SITE.themeColor,
    background_color: SITE.backgroundColor,
    lang: 'en',
    dir: 'ltr',
    categories: ['productivity', 'utilities'],
    prefer_related_applications: false,
    // Phase 4: installed app appears in the OS share sheet (POST handled by the service
    // worker, which stores the payload locally and redirects to /share-target/), and can
    // be registered as an opener for images, PDF, JSON, XML, CSV, Markdown and text files
    // (files arrive on /share-target/ through window.launchQueue).
    share_target: {
      action: withBase('/share-target/'),
      method: 'POST',
      enctype: 'multipart/form-data',
      params: {
        title: 'title',
        text: 'text',
        url: 'url',
        files: [{ name: SHARE_FILES_FIELD, accept: SHARE_FILE_ACCEPT }],
      },
    },
    file_handlers: [
      {
        action: withBase('/share-target/?source=file-handler'),
        accept: FILE_HANDLER_ACCEPT,
      },
    ],
    launch_handler: { client_mode: 'navigate-existing' },
    icons: [
      ...ICON_SIZES.map((size) => ({
        src: withBase(`/icons/icon-${size}.png`),
        sizes: `${size}x${size}`,
        type: 'image/png',
        purpose: 'any' as const,
      })),
      { src: withBase('/icons/maskable-192.png'), sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: withBase('/icons/maskable-512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    screenshots: [
      {
        src: withBase('/screenshots/wide-1280x720.png'),
        sizes: '1280x720',
        type: 'image/png',
        form_factor: 'wide',
        label: 'Toolbox homepage with instant tool search and categories',
      },
      {
        src: withBase('/screenshots/narrow-720x1280.png'),
        sizes: '720x1280',
        type: 'image/png',
        form_factor: 'narrow',
        label: 'Toolbox on a phone — tools that work offline',
      },
    ],
    shortcuts: [
      {
        name: 'JSON Formatter',
        short_name: 'JSON',
        description: 'Format and validate JSON in your browser',
        url: withBase('/tools/developer/json-formatter/?source=pwa'),
        icons: [{ src: withBase('/icons/shortcut-json.png'), sizes: '96x96', type: 'image/png' }],
      },
      {
        name: 'Word Counter',
        short_name: 'Word Count',
        description: 'Count words, characters and reading time',
        url: withBase('/tools/text/word-counter/?source=pwa'),
        icons: [{ src: withBase('/icons/shortcut-word.png'), sizes: '96x96', type: 'image/png' }],
      },
      {
        name: 'Image Compressor',
        short_name: 'Compress',
        description: 'Compress images without uploading them',
        url: withBase('/tools/image/image-compressor/?source=pwa'),
        icons: [{ src: withBase('/icons/shortcut-image.png'), sizes: '96x96', type: 'image/png' }],
      },
    ],
  };
}
