import { Redis } from '@upstash/redis';
import {
	KV_REST_API_URL,
	KV_REST_API_TOKEN,
	corebalance_KV_REST_API_URL,
	corebalance_KV_REST_API_TOKEN
} from '$app/env/private';

// Soporte para variables con y sin prefijo
const redisUrl = KV_REST_API_URL || corebalance_KV_REST_API_URL;
const redisToken = KV_REST_API_TOKEN || corebalance_KV_REST_API_TOKEN;

export const redis = (redisUrl && redisToken)
	? new Redis({ url: redisUrl, token: redisToken })
	: null;
