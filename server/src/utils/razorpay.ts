import crypto from 'crypto';
import Razorpay from 'razorpay';
import { config } from '../config.js';

let client: Razorpay | null = null;

export function getRazorpayClient(): Razorpay | null {
  if (!config.hasRazorpay) return null;
  if (!client) {
    client = new Razorpay({
      key_id: config.razorpayKeyId,
      key_secret: config.razorpayKeySecret,
    });
  }
  return client;
}

export function verifyRazorpaySignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
): boolean {
  if (!config.razorpayKeySecret) return false;
  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expected = crypto
    .createHmac('sha256', config.razorpayKeySecret)
    .update(body)
    .digest('hex');
  return expected === razorpaySignature;
}

export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  if (!config.razorpayWebhookSecret || !signature) return false;
  const expected = crypto
    .createHmac('sha256', config.razorpayWebhookSecret)
    .update(rawBody)
    .digest('hex');
  return expected === signature;
}
