import * as cdk from 'aws-cdk-lib/core';
import { Construct } from 'constructs';
import { Runtime } from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { join } from 'node:path';
// import * as sqs from 'aws-cdk-lib/aws-sqs';

export class BackendStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // The code that defines your stack goes here

    // example resource
    // const queue = new sqs.Queue(this, 'BackendQueue', {
    //   visibilityTimeout: cdk.Duration.seconds(300)
    // });

    // add lambda definition to CDK stack
    const listDonationCenters = new NodejsFunction(this, 'ListDonationCenters', {
      // tells which file to package
      entry: join(__dirname, '../lambda/listDonationCenter.ts'),
      // tells lambda which function to call
      handler: 'handler',
      // tells AWS to run using Node.js 22
      runtime: Runtime.NODEJS_22_X,
    });
    
  }
}
