import { Stack } from 'aws-cdk-lib';
import * as wafv2 from 'aws-cdk-lib/aws-wafv2';

export interface AppSyncWafStackProps {
  stack: Stack;
  appSyncApiArn: string;
}

export class AppSyncWafStack {
  constructor(props: AppSyncWafStackProps) {
    const webAcl = new wafv2.CfnWebACL(props.stack, 'AppSyncWebACL', {
      scope: 'REGIONAL',
      defaultAction: { allow: {} },
      visibilityConfig: {
        sampledRequestsEnabled: true,
        cloudWatchMetricsEnabled: true,
        metricName: 'AppSyncWebACL',
      },
      rules: [
        {
          name: 'RateLimitRule',
          priority: 1,
          statement: {
            rateBasedStatement: {
              limit: 2000,
              aggregateKeyType: 'IP',
            },
          },
          action: { block: {} },
          visibilityConfig: {
            sampledRequestsEnabled: true,
            cloudWatchMetricsEnabled: true,
            metricName: 'RateLimitRule',
          },
        },
      ],
    });

    new wafv2.CfnWebACLAssociation(props.stack, 'AppSyncWebACLAssociation', {
      resourceArn: props.appSyncApiArn,
      webAclArn: webAcl.attrArn,
    });
  }
}
