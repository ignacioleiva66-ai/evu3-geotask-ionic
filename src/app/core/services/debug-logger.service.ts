import { Injectable } from '@angular/core';

export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR' | 'PERF';

export interface TelemetryEntry {
  timestamp: string;
  level: LogLevel;
  module: string;
  message: string;
  durationMs?: number;
  metadata?: Record<string, unknown>;
}

@Injectable({ providedIn: 'root' })
export class DebugLoggerService {
  private readonly maxEntries = 200;
  private logs: TelemetryEntry[] = [];
  private timers = new Map<string, number>();

  log(level: LogLevel, module: string, message: string, metadata?: Record<string, unknown>, durationMs?: number): void {
    const entry: TelemetryEntry = {
      timestamp: new Date().toISOString(),
      level,
      module,
      message,
      durationMs,
      metadata
    };

    this.logs.unshift(entry);
    if (this.logs.length > this.maxEntries) {
      this.logs.pop();
    }

    const prefix = `[EVU3][${entry.level}][${module}]`;
    if (level === 'ERROR') {
      console.error(prefix, message, metadata ?? '');
    } else if (level === 'WARN') {
      console.warn(prefix, message, metadata ?? '');
    } else {
      console.info(prefix, message, durationMs !== undefined ? `(${durationMs.toFixed(2)}ms)` : '', metadata ?? '');
    }
  }

  startTimer(operationId: string): void {
    this.timers.set(operationId, performance.now());
  }

  endTimer(operationId: string, module: string, message: string, metadata?: Record<string, unknown>): number {
    const start = this.timers.get(operationId);
    const duration = start !== undefined ? performance.now() - start : 0;
    this.timers.delete(operationId);
    this.log('PERF', module, message, metadata, duration);
    return duration;
  }

  getRecentLogs(): TelemetryEntry[] {
    return [...this.logs];
  }

  getMemorySnapshot(): { usedJSHeapMB: number | null; totalJSHeapMB: number | null } {
    const perfWithMem = performance as Performance & {
      memory?: { usedJSHeapSize: number; totalJSHeapSize: number };
    };
    if (perfWithMem.memory) {
      return {
        usedJSHeapMB: +(perfWithMem.memory.usedJSHeapSize / 1048576).toFixed(2),
        totalJSHeapMB: +(perfWithMem.memory.totalJSHeapSize / 1048576).toFixed(2)
      };
    }
    return { usedJSHeapMB: null, totalJSHeapMB: null };
  }
}
