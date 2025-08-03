/**
 * Simple logger utility for backend services
 */

import type { Logger } from '../types/index.js';

class SimpleLogger implements Logger {
  private readonly prefix: string;

  constructor(prefix = 'APP') {
    this.prefix = prefix;
  }

  private formatMessage(level: string, message: string): string {
    const timestamp = new Date().toISOString();
    return `[${timestamp}] [${level}] [${this.prefix}] ${message}`;
  }

  info(message: string, ...args: unknown[]): void {
    console.log(this.formatMessage('INFO', message), ...args);
  }

  warn(message: string, ...args: unknown[]): void {
    console.warn(this.formatMessage('WARN', message), ...args);
  }

  error(message: string, ...args: unknown[]): void {
    console.error(this.formatMessage('ERROR', message), ...args);
  }

  debug(message: string, ...args: unknown[]): void {
    console.debug(this.formatMessage('DEBUG', message), ...args);
  }
}

export const createLogger = (prefix?: string): Logger =>
  new SimpleLogger(prefix);

export const defaultLogger = createLogger('DB');
