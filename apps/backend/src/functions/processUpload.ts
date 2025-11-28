/**
 * Process Upload Lambda Function
 *
 * Processes file uploads to S3 bucket (image optimization, metadata extraction, etc.)
 */

import type { Handler, S3Event, Context } from 'aws-lambda';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { DynamoDBService, Tables } from '../lib/dynamodb.js';

const s3Client = new S3Client({ region: process.env.AWS_REGION });

export const handler: Handler<S3Event> = async (
  event: S3Event,
  context: Context,
) => {
  console.log('Process Upload started', { event, context });

  try {
    for (const record of event.Records) {
      const bucket = record.s3.bucket.name;
      const key = record.s3.object.key;
      const size = record.s3.object.size;

      console.log('Processing upload:', { bucket, key, size });

      // Extract user ID from the key (assuming format: uploads/{userId}/{filename})
      const keyParts = key.split('/');
      if (keyParts.length < 2 || keyParts[0] !== 'uploads') {
        console.log('Skipping non-user upload:', key);
        continue;
      }

      const userId = keyParts[1];
      if (!userId) {
        console.log('Could not extract userId from key:', key);
        continue;
      }
      const filename = keyParts.slice(2).join('/');

      // Get file metadata
      const getObjectResponse = await s3Client.send(
        new GetObjectCommand({
          Bucket: bucket,
          Key: key,
        }),
      );

      const contentType =
        getObjectResponse.ContentType || 'application/octet-stream';

      // Process different file types
      if (contentType.startsWith('image/')) {
        await processImageUpload(userId, key, bucket, contentType, size);
      } else {
        await processGenericUpload(userId, key, bucket, contentType, size);
      }

      console.log('Upload processed successfully:', {
        userId,
        filename,
        contentType,
        size,
      });
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        message: 'Uploads processed successfully',
        processedCount: event.Records.length,
      }),
    };
  } catch (error) {
    console.error('Upload processing failed:', error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        message: 'Upload processing failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
    };
  }
};

async function processImageUpload(
  userId: string,
  key: string,
  bucket: string,
  contentType: string,
  size: number,
): Promise<void> {
  // For now, just log the image processing
  // In a full implementation, you would:
  // 1. Resize/optimize the image
  // 2. Generate thumbnails
  // 3. Extract EXIF data
  // 4. Scan for inappropriate content

  console.log('Processing image upload:', {
    userId,
    key,
    contentType,
    size,
  });

  // Update user's profile picture if this is a profile image
  if (key.includes('profile-picture')) {
    const profilePictureUrl = `https://${bucket}.s3.amazonaws.com/${key}`;

    try {
      await DynamoDBService.update(
        Tables.USERS,
        { id: userId },
        { profilePictureUrl },
      );

      console.log('Updated user profile picture:', {
        userId,
        profilePictureUrl,
      });
    } catch (error) {
      console.error('Failed to update user profile picture:', error);
    }
  }
}

async function processGenericUpload(
  userId: string,
  key: string,
  bucket: string,
  contentType: string,
  size: number,
): Promise<void> {
  console.log('Processing generic upload:', {
    userId,
    key,
    contentType,
    size,
  });

  // Log file upload for audit purposes
  const uploadRecord = {
    id: `upload_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    userId,
    bucket,
    key,
    contentType,
    size,
    uploadedAt: new Date().toISOString(),
    processed: true,
  };

  // You could store upload records in a separate table for audit/analytics
  console.log('Upload record created:', uploadRecord);
}
