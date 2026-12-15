/*
Questions to be answered by the data analytics stack:

All stats by environment (DEV, QA, Staging, PROD)

1) How many an Open Gateway API was consumed per API per day/month/year?
    - Top Y most consumed API
    - Bottom Y most consumed API
    - With the costs of Open Gateway API consumption
    - By the mobile application (Android or iOS)
    - By the web application
    - By the mobile application and web application

2) How many mobile user sign up per day/month/year?
    - With the costs of Open Gateway API consumption

3) How many mobile user sign in per day/month/year?
    - With the costs of Open Gateway API consumption

4) How many phone number association per day/month/year?
    - With the costs of Open Gateway API consumption

5) How many user data check (KYC Match) per day/month/year?
    - With the costs of Open Gateway API consumption

6) How many banking transactions (several Open Gateway API) per day/month/year?
    - With the costs of Open Gateway API consumption

7) How many "NEW FEATURE" (several Open Gateway API) per day/month/year?
    - With the costs of Open Gateway API consumption


Do not implement yet:    
x) How many web user sign up per day/month/year?

x) How many web user sign in per day/month/year?

x) Mobile feature Y usage per day/month/year?
    - Not related to Open Gateway API consumption
    - This is to measure engagement

x) Web feature Y usage per day/month/year?
    - Not related to Open Gateway API consumption
    - This is to measure engagement

*/

import { Stack, StackProps, RemovalPolicy, Duration } from "aws-cdk-lib";
import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import * as firehose from "aws-cdk-lib/aws-kinesisfirehose";
import * as glue from "@aws-cdk/aws-glue-alpha";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as athena from "aws-cdk-lib/aws-athena";


export interface AnalyticsStackProps extends StackProps {
    analyticsBucket: s3.Bucket;
}

export class AnalyticsStack extends cdk.Stack {
    public readonly openGatewayAnalyticsStream: firehose.DeliveryStream;

    constructor(scope: Construct, id: string, props: AnalyticsStackProps) {
        super(scope, id, props);

        const analyticsDatabase = this.createAnalyticsDatabase();

        this.createAthenaWorkgroup(props);

        this.openGatewayAnalyticsStream = this.createOpenGatewayAnalyticsInfra(
            analyticsDatabase,
            props
        );
    }

    private createOpenGatewayAnalyticsInfra(
        database: glue.Database,
        props: AnalyticsStackProps
    ) {
        const openGatewayAnalyticsStream = new firehose.DeliveryStream(
            this,
            "OpenGatewayAnalyticsDeliveryStream",
            {
                deliveryStreamName: "open-gateway-analytics-delivery",
                destination: new firehose.S3Bucket(props.analyticsBucket, {
                    compression: firehose.Compression.GZIP,
                    bufferingInterval: cdk.Duration.seconds(60),
                    bufferingSize: cdk.Size.mebibytes(1),
                    dataOutputPrefix:
                        "open-gateway-analytics/year=!{timestamp:yyyy}/month=!{timestamp:MM}/day=!{timestamp:dd}/",
                    errorOutputPrefix: "error/",
                }),
            }
        );

        const openGatewayAnalyticsTable = new glue.S3Table(this, "OpenGatewayAnalyticsTable", {
            database: database,
            tableName: "open-gateway-analytics",
            // CDK 2.272: S3Table takes a `storage` (S3TableStorage) instead of a raw `bucket`.
            storage: glue.S3TableStorage.fromBucket(props.analyticsBucket),
            s3Prefix: "open-gateway-analytics/",
            columns: [
                {
                    name: "type",
                    type: glue.Schema.STRING,
                    comment: "The Open Gateway operation type, such as NUMBER_VERIFICATION, SIM_SWAP, DEVICE_SWAP",
                },
                {
                    name: "flow",
                    type: glue.Schema.STRING,
                    comment: "The application flow, which uses Open Gateway API, such as SIGNIN (which uses NUMBER_VERIFICATION, SIM_SWAP, DEVICE_SWAP)",
                },
                {
                    name: "device",
                    type: glue.Schema.STRING,
                    comment: "The requester device type, such as WEB, ANDROID or IOS",
                },
                {
                    name: "carrier",
                    type: glue.Schema.STRING,
                    comment: "The mobile carrier, such as VIVO S.A. or Claro S.A.",
                },
                {
                    name: "cost",
                    type: glue.Schema.FLOAT,
                    comment: "The unitary cost of the Open Gateway operation type",
                },
                {
                    name: "timestamp",
                    type: glue.Schema.STRING,
                    comment: "The timestamp of the request",
                },
            ],
            partitionKeys: [
                {
                    name: "year",
                    type: glue.Schema.STRING,
                    comment: "The year when the URL was requested",
                },
                {
                    name: "month",
                    type: glue.Schema.STRING,
                    comment: "The month when the URL was requested",
                },
                {
                    name: "day",
                    type: glue.Schema.STRING,
                    comment: "The day when the URL was requested",
                },
            ],
            dataFormat: glue.DataFormat.JSON,
            parameters: {
                "projection.enabled": "true",
                "projection.year.type": "integer",
                "projection.year.range": "2020,2120",
                "projection.month.type": "integer",
                "projection.month.range": "01,12",
                "projection.month.digits": "2",
                "projection.day.type": "integer",
                "projection.day.range": "01,31",
                "projection.day.digits": "2",
                "storage.location.template": `s3://${props.analyticsBucket.bucketName}/open-gateway-analytics/year=\${year}/month=\${month}/day=\${day}/`,
            },
            storageParameters: [
                glue.StorageParameter.compressionType(glue.CompressionType.GZIP),
            ],
        });

        return openGatewayAnalyticsStream;
    }

    private createAthenaWorkgroup(props: AnalyticsStackProps) {
        const athenaWorkgroup = new athena.CfnWorkGroup(
            this,
            "xGOGW1AnalyticsWorkgroup",
            {
                name: "analytics-workgroup",
                description: "Workgroup for the Open Gateway project queries",
                workGroupConfiguration: {
                    resultConfiguration: {
                        outputLocation: `s3://${props.analyticsBucket.bucketName}/athena-results/`,
                    },
                    enforceWorkGroupConfiguration: true,
                    publishCloudWatchMetricsEnabled: true,
                },
            }
        );

        return athenaWorkgroup;
    }

    private createAnalyticsDatabase() {
        const analyticsDatabase = new glue.Database(
            this,
            "xGOGW1AnalyticsDatabase2",
            {
                databaseName: "xgogw1-analytics",
                description: "Database for the Open Gateway project analytics",
            }
        );

        return analyticsDatabase;
    }
}