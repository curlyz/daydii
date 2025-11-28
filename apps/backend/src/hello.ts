export const handler = async (_event: any) => {
  return {
    statusCode: 200,
    body: JSON.stringify({
      message: 'Hello from SST!',
      region: process.env.AWS_REGION,
      stage: process.env.STAGE,
    }),
  };
};
