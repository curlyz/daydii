/// <reference path="./.sst/platform/config.d.ts" />

export default $config({
  app(input) {
    return {
      name: 'daydii-backend',
      removal: input?.stage === 'production' ? 'retain' : 'remove',
      home: 'aws',
      providers: {
        aws: {
          region: 'ap-southeast-1', // Singapore region
          profile: 'aws_profile_youth_minus', // Use specified AWS profile
          defaultTags: {
            tags: {
              Project: 'RISE',
              Environment: input?.stage || 'dev',
              ManagedBy: 'SST',
              Application: 'Daydii-Backend',
            },
          },
        },
      },
    };
  },
  async run() {
    await import('./stacks/API-simple');
  },
});
