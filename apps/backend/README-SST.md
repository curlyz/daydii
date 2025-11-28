# Daydii Backend - SST Serverless Deployment

This document provides instructions for deploying the Daydii backend using SST (Serverless Stack) on AWS.

## Architecture Overview

- **Framework**: Hono + tRPC for type-safe APIs
- **Runtime**: AWS Lambda (Node.js 20.x)
- **Database**: Amazon DynamoDB
- **Storage**: Amazon S3
- **Infrastructure**: SST v3 for Infrastructure as Code

## Prerequisites

1. **AWS Account** with appropriate permissions
2. **AWS CLI** configured with profile `aws_profile_youth_minus`
3. **Node.js 20+** and **Yarn 1.22+**
4. **SST CLI** installed globally (optional but recommended)

### AWS Profile Configuration

Ensure your AWS CLI is configured with the correct profile:

```bash
# Verify your AWS profile is set up
aws configure list --profile aws_profile_youth_minus

# If not configured, set it up
aws configure --profile aws_profile_youth_minus
```

**Region**: All resources will be deployed to **Singapore (ap-southeast-1)**

### AWS Resource Tagging

All AWS resources are automatically tagged with:

- **Project**: `RISE` (Main project identifier)
- **Environment**: `dev/staging/production` (Based on deployment stage)
- **ManagedBy**: `SST` (Infrastructure management tool)
- **Application**: `Daydii-Backend` (Application identifier)

Additional component-specific tags:

- **Component**: `Database/Storage/Compute/API`
- **Service**: Specific service type (e.g., `BackgroundJob`, `APIGateway`)
- **DataType**: Data classification (e.g., `UserProfiles`, `UserUploads`)

## Quick Start

### 1. Install Dependencies

```bash
cd apps/backend
yarn install
```

### 2. Configure Environment Variables

Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

Update the required values in `.env`:

```bash
# Required for development
JWT_SECRET=your_super_secure_jwt_secret_key_here
CLERK_PUBLISHABLE_KEY=pk_test_your_clerk_key
CLERK_SECRET_KEY=sk_test_your_clerk_secret_key
```

### 3. Deploy to Development

```bash
# Start SST development mode (creates resources and enables live reload)
yarn sst:dev
```

This command will:

- Create all AWS resources (DynamoDB tables, S3 buckets, Lambda functions)
- Deploy your functions with live reload capability
- Provide a development API endpoint

### 4. Production Deployment

```bash
# Deploy to production stage
yarn sst:deploy --stage prod
```

## SST Commands Reference

| Command                           | Description                             |
| --------------------------------- | --------------------------------------- |
| `yarn sst:dev`                    | Start development mode with live reload |
| `yarn sst:deploy`                 | Deploy to production                    |
| `yarn sst:deploy --stage staging` | Deploy to specific stage                |
| `yarn sst:remove`                 | Remove all resources                    |
| `yarn sst:console`                | Open SST Console (resource dashboard)   |
| `yarn sst:secrets`                | Manage secrets                          |

## Infrastructure Components

### DynamoDB Tables

- **Users** - User profiles and authentication data
- **Habits** - User habits and configurations
- **HabitCompletions** - Habit completion records
- **SleepSessions** - Sleep tracking data
- **SmartAlarms** - Intelligent alarm data
- **SportsActivities** - Sports community activities

### S3 Buckets

- **UserUploads** - Profile pictures and user content
- **AnalyticsData** - Analytics reports and exports
- **DataBackup** - Backup storage for redundancy

### Lambda Functions

- **Main API** - Hono tRPC application handler
- **AnalyticsProcessor** - Background analytics processing
- **SleepProcessor** - Sleep intelligence processing
- **ProcessUpload** - S3 upload processing

## Configuration Management

### Secrets Management

Use SST's built-in secrets management:

```bash
# Set a secret
yarn sst secrets set JWT_SECRET "your_secret_value"

# List secrets
yarn sst secrets list

# Remove a secret
yarn sst secrets remove JWT_SECRET
```

### Environment Variables

Environment variables are managed in the SST stack configuration (`stacks/API.ts`):

- **Development**: Automatically injected by SST
- **Production**: Set via SST secrets or environment variables

### Stage-Specific Configuration

SST supports multiple deployment stages:

```bash
# Development (default)
yarn sst:dev

# Staging
yarn sst:deploy --stage staging

# Production
yarn sst:deploy --stage prod
```

Each stage creates isolated resources with stage-specific naming.

## Development Workflow

### Local Development

1. **Start SST Dev Mode**:

   ```bash
   yarn sst:dev
   ```

2. **Live Reload**: Your functions automatically update when you save files

3. **Debug**: Use console.log statements - they appear in your terminal

4. **Test Endpoints**: Use the provided API Gateway URL

### Testing

```bash
# Run unit tests
yarn test

# Run integration tests (requires deployed resources)
yarn test:integration
```

### Code Quality

```bash
# Run all quality checks
yarn quality-check

# Individual checks
yarn lint:check
yarn format:check
yarn type-check
```

## Monitoring & Debugging

### SST Console

Open the SST Console for real-time monitoring:

```bash
yarn sst:console
```

Features:

- Function logs in real-time
- DynamoDB data browser
- S3 bucket browser
- Performance metrics

### CloudWatch Logs

All Lambda functions automatically log to CloudWatch:

- Function execution logs
- Error tracking
- Performance metrics
- Custom application logs

### Debugging Tips

1. **Local Debugging**: Use SST dev mode for immediate feedback
2. **Remote Debugging**: Check CloudWatch logs for production issues
3. **DynamoDB**: Use SST Console to browse table data
4. **S3**: Monitor uploads and processing in SST Console

## Performance Optimization

### Lambda Configuration

Functions are optimized for performance:

- **Memory**: 1024 MB (adjustable per function)
- **Timeout**: 30 seconds for API, 5 minutes for background jobs
- **Runtime**: Node.js 20.x with ES modules

### DynamoDB Optimization

- **On-demand billing** for automatic scaling
- **Point-in-time recovery** enabled
- **TTL attributes** for automatic data cleanup
- **Global Secondary Indexes** for efficient queries

### Caching Strategy

- Lambda execution context reuse
- DynamoDB connection pooling
- S3 client reuse across invocations

## Security Best Practices

### IAM Permissions

SST automatically creates least-privilege IAM roles:

- Functions can only access their required resources
- No cross-function access unless explicitly configured
- Secrets are encrypted and access-controlled

### API Security

- **CORS** configured for specific origins
- **Rate limiting** implemented
- **JWT validation** for protected endpoints
- **Input validation** using Zod schemas

### Data Protection

- **Encryption at rest** for DynamoDB and S3
- **Encryption in transit** for all API calls
- **TTL attributes** for automatic data cleanup
- **Backup strategy** with separate S3 bucket

## Cost Optimization

### Pay-per-use Model

- **Lambda**: Only pay for execution time
- **DynamoDB**: On-demand pricing scales to zero
- **S3**: Pay for storage and requests only
- **API Gateway**: Pay per API call

### Cost Monitoring

Monitor costs in AWS Cost Explorer:

- Set up billing alerts
- Track costs by service and stage
- Optimize based on usage patterns

## Troubleshooting

### Common Issues

1. **Deployment Fails**

   ```bash
   # Clean and retry
   yarn sst:remove
   yarn sst:deploy
   ```

2. **Function Timeout**

   - Check CloudWatch logs
   - Increase timeout in stack configuration
   - Optimize database queries

3. **Permission Errors**

   - Verify IAM permissions in SST Console
   - Check AWS CLI configuration
   - Ensure secrets are properly set

4. **Development Mode Issues**
   ```bash
   # Restart development mode
   pkill -f sst
   yarn sst:dev
   ```

### Support Resources

- [SST Documentation](https://docs.sst.dev/)
- [AWS Lambda Best Practices](https://docs.aws.amazon.com/lambda/latest/dg/best-practices.html)
- [DynamoDB Best Practices](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/best-practices.html)

## Migration from Other Platforms

### From Railway/Fly.io

1. Export environment variables from current platform
2. Set up AWS resources using SST
3. Update mobile app API endpoints
4. Migrate data using provided scripts

### From Traditional Servers

1. Replace Prisma with DynamoDB service layer
2. Update file uploads to use S3
3. Convert cron jobs to scheduled Lambda functions
4. Update monitoring and logging setup

## Next Steps

After successful deployment:

1. **Monitor Performance**: Set up CloudWatch dashboards
2. **Configure Alerts**: Set up SNS notifications for errors
3. **Backup Strategy**: Configure automated backups
4. **CI/CD Pipeline**: Set up GitHub Actions for automated deployments
5. **Load Testing**: Test your API endpoints under load

For production deployments, consider:

- Setting up multiple environments (staging, production)
- Implementing blue-green deployments
- Adding WAF protection for API Gateway
- Setting up VPC endpoints for enhanced security
