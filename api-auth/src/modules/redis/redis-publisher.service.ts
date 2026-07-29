import { Injectable, OnModuleDestroy, OnModuleInit, Logger } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisPublisherService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisPublisherService.name);
  private publisher: Redis;

  async onModuleInit() {
    const url = process.env.REDIS_URL || 'redis://localhost:6379';
    this.publisher = new Redis(url);
    this.publisher.on('error', (err) => {
      this.logger.error(`Redis publisher error: ${err.message}`);
    });
    this.publisher.on('connect', () => {
      this.logger.log('Redis publisher connected');
    });
  }

  async publish(channel: string, message: Record<string, unknown>): Promise<void> {
    try {
      const payload = JSON.stringify(message);
      await this.publisher.publish(channel, payload);
      this.logger.debug(`Published to ${channel}: ${payload}`);
    } catch (err) {
      this.logger.error(`Failed to publish to ${channel}: ${(err as Error).message}`);
    }
  }

  async onModuleDestroy() {
    try {
      await this.publisher.quit();
    } catch {
      this.publisher.disconnect();
    }
  }
}
