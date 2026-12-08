import * as fs from 'node:fs';
import * as path from 'node:path';
import * as cdk from 'aws-cdk-lib/core';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as logs from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';

// Existing console resources
const EXISTING = {
  restApiId: '4n4dvnhirb',
  rootResourceId: '7fho5wxbbi',
  stageName: 'Initial',
  vpcId: 'vpc-064f1c06e246a4166',
  dbSecurityGroupId: 'sg-0c4493731b9d8edba',
};

const ALLOWED_ORIGINS = apigateway.Cors.ALL_ORIGINS;

// Read from backend/.env
const DB_KEYS = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'] as const;

const readDbEnvironment = (): Record<string, string> => {
  const envFile = path.join(__dirname, '..', '.env');
  if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

  const missing = DB_KEYS.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing ${missing.join(', ')}. Copy backend/.env.example to backend/.env and fill it in.`);
  }
  return Object.fromEntries(DB_KEYS.map((key) => [key, process.env[key]!]));
};

const lambdaCode = (folder: string): lambda.Code => {
  const dir = path.join(__dirname, '..', folder);
  if (!fs.existsSync(path.join(dir, 'node_modules', 'mysql2'))) {
    throw new Error(`Run "npm install" in backend/${folder} before deploying.`);
  }
  return lambda.Code.fromAsset(dir, {
    exclude: ['README.md', '*.zip', '.DS_Store', '.Rhistory'],
  });
};

export class BackendStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const dbEnvironment = readDbEnvironment();

    const vpc = ec2.Vpc.fromLookup(this, 'DefaultVpc', { vpcId: EXISTING.vpcId });
    const dbSecurityGroup = ec2.SecurityGroup.fromSecurityGroupId(
      this, 'DbSecurityGroup', EXISTING.dbSecurityGroupId, { mutable: false },
    );

    const api = apigateway.RestApi.fromRestApiAttributes(this, 'DonazionApi', {
      restApiId: EXISTING.restApiId,
      rootResourceId: EXISTING.rootResourceId,
    });

    const routes: apigateway.Resource[] = [];
    const protectedMethods: apigateway.Method[] = [];

    // Lambda + route for one use case
    const addUseCase = (
      functionName: string,
      folder: string,
      method: 'GET' | 'POST',
      routePath: string,
      handlerFile = 'index',
      handlerName = 'handler',
    ) => {
      const reuseLogGroup = functionName === 'ListWishlistItems' || functionName === 'RemoveWishlistItem';
      const fn = new lambda.Function(this, `${functionName}Function`, {
        functionName,
        ...(reuseLogGroup ? {
          logGroup: logs.LogGroup.fromLogGroupName(
            this, `Existing${functionName}LogGroup`, `/aws/lambda/${functionName}`,
          ),
        } : {}),
        runtime: lambda.Runtime.NODEJS_22_X,
        handler: `${handlerFile}.${handlerName}`,
        code: lambdaCode(folder),
        timeout: cdk.Duration.seconds(10),
        memorySize: 256,
        environment: dbEnvironment,
        vpc,
        vpcSubnets: { subnetType: ec2.SubnetType.PUBLIC },
        allowPublicSubnet: true,
        securityGroups: [dbSecurityGroup],
      });

      const resource = api.root.addResource(routePath, {
        defaultCorsPreflightOptions: {
          allowOrigins: ALLOWED_ORIGINS,
          allowMethods: [method, 'OPTIONS'],
          allowHeaders: ['Content-Type', 'Authorization'],
        },
      });
      const isProtectedRoute = ['addWishlistItem', 'listWishlistItems', 'removeWishlistItem', 'editCategoryItem'].includes(routePath);
      const apiMethod = resource.addMethod(method, new apigateway.LambdaIntegration(fn),
        isProtectedRoute ? {
          authorizationType: apigateway.AuthorizationType.COGNITO,
          authorizer: { authorizerId: '81ithu' },
        } : undefined,
      );
      routes.push(resource);
      if (isProtectedRoute) protectedMethods.push(apiMethod);
    };

    addUseCase('AddCategory', 'add-category', 'POST', 'addCategory');
    addUseCase('ListCategories', 'list-categories', 'GET', 'listCategories');
    addUseCase('UploadCategoryItems', 'upload-category-items', 'POST', 'uploadCategoryItems');
    addUseCase('RemoveDonationCenter', 'remove-donation-center', 'POST', 'removeDonationCenter');
    addUseCase('RegisterDonationCenter', 'lib/register-dc', 'POST', 'registerDonationCenter', 'register-dc');
    addUseCase('ListDonationCenters', 'list-centers-upload', 'GET', 'listDonationCenters', 'index')
    addUseCase('ShowOrganizationDashboard', 'show-organization-dashboard', 'GET', 'showOrganizationDashboard', 'index')
    addUseCase('ShowCenterDashboard', 'show-center-dashboard', 'POST', 'showDonationCenterDashboard');
    addUseCase('ListItems', 'lib/list-items', 'POST', 'listItems', 'list-items');
    addUseCase('CompleteBoxDonation', 'complete-box-donation', 'POST', 'completeBoxDonation');
    addUseCase('RemoveCategory', 'remove-category', 'POST', 'removeCategory');
    addUseCase('RemoveCategoryItem', 'remove-category-item', 'POST', 'removeCategoryItem');
    addUseCase('SearchDonationCentersByWishlist', 'search-centers-by-wishlist', 'GET', 'searchDonationCentersByWishlist');
    addUseCase('AddWishlistItem', 'lib/add-wishlist-item', 'POST', 'addWishlistItem');
    addUseCase('ListWishlistItems', 'lib/add-wishlist-item', 'GET', 'listWishlistItems', 'index', 'listHandler');
    addUseCase('RemoveWishlistItem', 'lib/add-wishlist-item', 'POST', 'removeWishlistItem', 'index', 'removeHandler');
    addUseCase('ListInventory', 'list-inventory', 'GET', 'listInventory');
    addUseCase('ListLocations', 'list-locations', 'GET', 'listLocations');
    addUseCase('EditCategoryItem', 'edit-category-item', 'POST', 'editCategoryItem');

    // Bump when routes change
    const apiRevision = 17;
    const deployment = new apigateway.Deployment(this, `InitialStageDeployment${apiRevision}`, {
      api,
      stageName: EXISTING.stageName,
      retainDeployments: true,
      description: `CDK revision ${apiRevision}: ${routes.map((r) => r.path).join(', ')}`,
    });
    routes.forEach((route) => deployment.node.addDependency(route));
    protectedMethods.forEach((method) => deployment.node.addDependency(method));

    new cdk.CfnOutput(this, 'ApiBaseUrl', {
      value: `https://${EXISTING.restApiId}.execute-api.${this.region}.amazonaws.com/${EXISTING.stageName}/`,
    });
  }
}
