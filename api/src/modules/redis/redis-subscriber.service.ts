import { Injectable, OnModuleDestroy, OnModuleInit, Logger } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS_CHANNELS } from '../../common/redis-events';
import { AuthCacheService } from '../auth-cache/services/auth-cache.service';
import { UserCacheService } from '../auth-cache/services/user-cache.service';

@Injectable()
export class RedisSubscriberService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisSubscriberService.name);
  private subscriber: Redis;

  constructor(
    private readonly authCache: AuthCacheService,
    private readonly userCache: UserCacheService,
  ) {}

  async onModuleInit() {
    const url = process.env.REDIS_URL || 'redis://localhost:6379';
    this.subscriber = new Redis(url);

    this.subscriber.on('error', (err) => {
      this.logger.error(`Redis subscriber error: ${err.message}`);
    });

    this.subscriber.on('connect', () => {
      this.subscriber.subscribe(
        REDIS_CHANNELS.USER_UPSERT,
        REDIS_CHANNELS.USER_DELETED,
        REDIS_CHANNELS.ROLE_PERMISSIONS_CHANGED,
        REDIS_CHANNELS.PERMISSION_OVERRIDE_CHANGED,
        (err) => {
          if (err) {
            this.logger.error(`Failed to subscribe to Redis channels: ${err.message}`);
          } else {
            this.logger.log('Redis subscriber connected and listening');
          }
        },
      );
    });

    this.subscriber.on('message', (channel, message) => {
      this.handleMessage(channel, message).catch((err) =>
        this.logger.error(`Error handling Redis message: ${err.message}`),
      );
    });
  }

  private async handleMessage(channel: string, message: string) {
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(message);
    } catch {
      this.logger.warn(`Invalid JSON in Redis message on ${channel}`);
      return;
    }

    switch (channel) {
      case REDIS_CHANNELS.USER_UPSERT:
        await this.userCache.handleUpsert(data);
        break;
      case REDIS_CHANNELS.USER_DELETED:
        await this.userCache.handleDelete(data);
        break;
      case REDIS_CHANNELS.ROLE_PERMISSIONS_CHANGED:
        await this.authCache.handleRolePermissionsChanged(data);
        break;
      case REDIS_CHANNELS.PERMISSION_OVERRIDE_CHANGED:
        await this.authCache.handleOverrideChanged(data);
        break;
    }
  }

  async onModuleDestroy() {
    if (this.subscriber) {
      await this.subscriber.quit();
    }
  }
}
