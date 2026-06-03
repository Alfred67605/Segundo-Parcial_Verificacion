import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

type WrappedResponse = { data: unknown } | { data: unknown[]; meta: unknown };

@Injectable()
export class TransformInterceptor implements NestInterceptor {
  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Observable<WrappedResponse> {
    return next.handle().pipe(
      map((response: unknown): WrappedResponse => {
        if (
          response !== null &&
          typeof response === 'object' &&
          'data' in response &&
          'meta' in response
        ) {
          return response;
        }
        return { data: response ?? null };
      }),
    );
  }
}
