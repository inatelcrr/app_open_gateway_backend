import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
    return [
        {
            url: 'https://inatel.br/xgmobile/opengateway',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.5,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway',
                },
            },
        },
        {
            url: 'https://inatel.br/xgmobile/opengateway/user/signin',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.8,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/user/signin',
                },
            },
        },
        {
            url: 'https://inatel.br/xgmobile/opengateway/pages/docs/number-verification',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/docs/number-verification',
                },
            },
        },
        {
            url: 'https://inatel.br/xgmobile/opengateway/pages/docs/age-verification',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/docs/age-verification',
                },
            },
        },
        {
            url: 'https://inatel.br/xgmobile/opengateway/pages/docs/authorization-code-flow',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/docs/authorization-code-flow',
                },
            },
        },
        {
            url: 'https://inatel.br/xgmobile/opengateway/pages/docs/ciba-flow',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/docs/ciba-flow',
                },
            },
        },
        /*{
            url: 'https://inatel.br/xgmobile/opengateway/pages/docs/device-connectivity-status',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/docs/device-connectivity-status',
                },
            },
        },*/
        {
            url: 'https://inatel.br/xgmobile/opengateway/pages/docs/device-location-verification',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/docs/device-location-verification',
                },
            },
        },
        {
            url: 'https://inatel.br/xgmobile/opengateway/pages/docs/device-roaming-status',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/docs/device-roaming-status',
                },
            },
        },
        {
            url: 'https://inatel.br/xgmobile/opengateway/pages/docs/device-swap',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/docs/device-swap',
                },
            },
        },
        {
            url: 'https://inatel.br/xgmobile/opengateway/pages/docs/know-your-customer-match',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/docs/know-your-customer-match',
                },
            },
        },
        {
            url: 'https://inatel.br/xgmobile/opengateway/pages/docs/most-frequent-location',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/docs/most-frequent-location',
                },
            },
        },
        {
            url: 'https://inatel.br/xgmobile/opengateway/pages/docs/scam-signal',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/docs/scam-signal',
                },
            },
        },
        {
            url: 'https://inatel.br/xgmobile/opengateway/pages/docs/sim-swap',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/docs/sim-swap',
                },
            },
        },
        {
            url: 'https://inatel.br/xgmobile/opengateway/pages/docs/sms-2fa',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/docs/sms-2fa',
                },
            },
        },
        {
            url: 'https://inatel.br/xgmobile/opengateway/pages/docs/telco-index',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/docs/telco-index',
                },
            },
        },
        {
            url: 'https://inatel.br/xgmobile/opengateway/pages/docs/tenure',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/docs/tenure',
                },
            },
        },
        /*{
            url: 'https://inatel.br/xgmobile/opengateway/pages/mobileapp',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/mobileapp',
                },
            },
        },
        {
            url: 'https://inatel.br/xgmobile/opengateway/pages/course',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/course',
                },
            },
        },*/
        {
            url: 'https://inatel.br/xgmobile/opengateway/pages/policies/about',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/policies/about',
                },
            },
        },
        {
            url: 'https://inatel.br/xgmobile/opengateway/pages/policies/contact',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/policies/contact',
                },
            },
        },
        {
            url: 'https://inatel.br/xgmobile/opengateway/pages/policies/account-deletion',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/policies/account-deletion',
                },
            },
        },
        /*{
            url: 'https://inatel.br/xgmobile/opengateway/pages/policies/account-deletion/ios',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/policies/account-deletion/ios',
                },
            },
        },
        {
            url: 'https://inatel.br/xgmobile/opengateway/pages/policies/account-deletion/android',
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.9,
            alternates: {
                languages: {
                    pt: 'https://inatel.br/xgmobile/opengateway/pages/policies/account-deletion/android',
                },
            },
        },*/
    ]
}