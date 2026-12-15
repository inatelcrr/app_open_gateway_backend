import type { MetadataRoute } from 'next'
 
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: 'Googlebot',
        allow: ['/', '/user/signin', '/pages/docs/'],
        disallow: ['/app/user-info/', '/app/simulation', '/app/phone/details', '/app/phone/test', '/admin/', '/api/', '/_next/'],
        crawlDelay: 1,
      },
      {
        userAgent: ['Applebot', 'Bingbot'],
        allow: ['/', '/user/signin', '/pages/docs/'],
        disallow: ['/app/user-info/', '/app/simulation', '/app/phone/details', '/app/phone/test', '/admin/', '/api/', '/_next/'],
        crawlDelay: 1,
      },
      {
        userAgent: ['Facebookbot', 'Twitterbot', 'LinkedInBot'],
        allow: ['/', '/user/signin', '/pages/docs/'],
        disallow: ['/app/user-info/', '/app/simulation', '/app/phone/details', '/app/phone/test', '/admin/', '/_next/'],
      },
      {
        userAgent: '*',
        allow: ['/', '/user/signin', '/pages/docs/'],
        disallow: ['/app/user-info/', '/app/simulation', '/app/phone/details', '/app/phone/test', '/admin/', '/api/', '/_next/'],
        crawlDelay: 2,
      },
    ],
    sitemap: 'https://inatel.br/xgmobile/opengateway/sitemap.xml',
    host: 'https://inatel.br/xgmobile/opengateway',
  }
}